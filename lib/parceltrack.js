import { parcelsDb, logEvent } from './parcels';
import { aftershipLookup } from './aftership';
import { cardAlert } from './cardalerts';
const LBL = { created: 'Label created', transit: 'In transit', out: 'Out for delivery', delivered: 'Delivered', delayed: 'Delayed or exception', unknown: 'Not found yet' };
// Sorter: asks AfterShip where each parcel is (no tokens). A new number is asked at once (from addParcel); after that the carrier's own report sets the next check:
// label only = every 10 minutes (first 3 days), out for delivery and delivery day = every 2 hours, delayed = every 4 hours, nothing moved = tomorrow, moving = every 6 hours.
// Parcels of an order are followed here too (the order is updated with the same answer; the daily orders check stays as a back-up). A parcel in Dead letter is looked up too, but stays there.
function plan(r, p, first) {
  const today = new Date().toISOString().slice(0, 10);
  const age = Date.now() - new Date(p.created_at || Date.now()).getTime();
  // label made, nothing scanned yet: every 10 minutes until the carrier has a real scan (for the first 3 days; then once a day so an old dead label is not asked all day)
  if (r.status === 'created') return age < 3 * 86400000 ? { m: 10, n: 'label only: again in 10 minutes' } : { m: 1440, n: 'label only for 3 days: once a day' };
  // around the carrier's estimated time (from 1 hour before to 1 hour after): every 15 minutes; the check before the window is timed to land at its start
  if (r.eta && /T\d\d:\d\d/.test(String(r.eta)) && r.status !== 'delivered') {
    const e = String(r.eta); const t = new Date(/(Z|[+-]\d\d:?\d\d)$/.test(e) ? e : e.slice(0, 19) + '-05:00').getTime();
    if (!isNaN(t)) {
      const now = Date.now();
      if (now >= t - 3600000 && now <= t + 3600000) return { m: 15, n: 'around the estimated time: every 15 minutes' };
      if (now < t - 3600000) { const w = Math.ceil((t - 3600000 - now) / 60000); if (w <= 180) return { m: Math.max(w, 5), n: 'waiting for the estimated-time window' }; }
    }
  }
  if (r.status === 'out') return { m: 120, n: 'out for delivery: again in 2 hours' };
  if (r.eta && String(r.eta).slice(0, 10) <= today) return { m: 120, n: 'delivery day: again in 2 hours' };
  if (r.status === 'delayed') return { m: 240, n: 'delayed or exception: again in 4 hours' };
  if (!first && p.status === r.status && p.last_scan && p.last_scan === r.last_scan) return { m: 180, n: 'nothing new: again in 3 hours' };
  if (r.status === 'created') return { m: 1440, n: 'label only, carrier has not picked it up: tomorrow' };
  return { m: 60, n: 'moving: again in 1 hour' };
}
export async function trackOne(sql, p) {
  if (!process.env.AFTERSHIP_API_KEY) return { ok: false, reason: 'nokey' };
  const r = await aftershipLookup(p.tracking, p.carrier || '');
  if (!r.ok) return r;
  const [pp] = await sql`select order_id from parcels where id = ${p.id}`;
  const oid = pp && pp.order_id;
  if (!r.found) {
    const young = Date.now() - new Date(p.created_at || Date.now()).getTime() < 3 * 86400000;
    await sql`update parcels set checked_at = now(), next_check = now() + make_interval(mins => ${young ? 10 : 1440}), next_note = ${young ? 'carrier does not know it yet: again in 10 minutes' : 'carrier does not know it: tomorrow'} where id = ${p.id}`;
    await logEvent(sql, p.id, 'tracking', 'asked', 'carrier does not know this number yet');
    return { ok: true, found: false };
  }
  const del = r.status === 'delivered';
  const pl = plan(r, p, !p.checked_at);
  await sql`update parcels set status = ${r.status}, eta = ${r.eta}, last_scan = ${r.last_scan}, steps = ${r.steps ? JSON.stringify(r.steps) : null}::jsonb, carrier = coalesce(${r.carrier}, carrier), box = ${p.box === 'dead' ? 'dead' : del ? 'delivered' : 'transit'}, delivered_at = ${del ? new Date().toISOString() : null}, checked_at = now(), next_check = ${del ? null : new Date(Date.now() + pl.m * 60000).toISOString()}, next_note = ${del ? 'delivered: no more checks' : pl.n}, updated_at = now() where id = ${p.id}`;
  if (r.status && r.status !== p.status) { try { const [c] = await sql`select job, element_id from parcels where id = ${p.id}`; if (c) await cardAlert(sql, c.job, c.element_id, 'status', (r.carrier || p.carrier || 'Parcel') + ' ' + p.tracking + ': ' + (LBL[r.status] || r.status) + (r.last_scan ? ' (' + r.last_scan + ')' : '')); } catch (e) { /* optional */ } }
  if (oid) { try { await sql`update orders set status = ${r.status}, carrier = coalesce(${r.carrier}, carrier), eta = ${r.eta}, last_scan = ${r.last_scan}, steps = ${r.steps ? JSON.stringify(r.steps) : null}::jsonb, checked_at = now() where id = ${oid}`; } catch (e) { /* the order keeps its own daily check */ } }
  await logEvent(sql, p.id, 'tracking', del ? 'delivered' : 'asked', (r.status || '') + (r.last_scan ? ' · ' + r.last_scan : '') + (del ? '' : ' · ' + pl.n));
  return { ok: true, found: true };
}
export async function trackParcels(limit = 8) {
  if (!process.env.AFTERSHIP_API_KEY) return { ok: true, skipped: 'no key' };
  const sql = await parcelsDb();
  const rows = await sql`select id, tracking, carrier, box, status, last_scan, checked_at, created_at from parcels where (box in ('transit', 'dead') and coalesce(status, '') <> 'delivered' or box in ('transit', 'dead', 'delivered') and steps is null and (checked_at is null or checked_at < now() - interval '1 day')) and (status = 'created' and created_at > now() - interval '3 days' and (checked_at is null or checked_at < now() - interval '10 minutes') or next_check is not null and next_check <= now() or next_check is null and (checked_at is null or checked_at < now() - interval '3 hours')) and created_at > now() - interval '60 days' order by checked_at nulls first, id limit ${limit}`;
  let looked = 0, found = 0;
  for (const p of rows) {
    const r = await trackOne(sql, p);
    if (!r.ok) { if (r.reason === 'badkey' || r.reason === 'limit' || r.reason === 'nokey') break; continue; }
    looked++; if (r.found) found++;
  }
  return { ok: true, looked, found };
}
