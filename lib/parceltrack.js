import { parcelsDb, logEvent } from './parcels';
import { aftershipLookup } from './aftership';
import { cardAlert } from './cardalerts';
const LBL = { created: 'Label created', transit: 'In transit', out: 'Out for delivery', delivered: 'Delivered', delayed: 'Delayed or exception', unknown: 'Not found yet' };
// Sorter: asks AfterShip where each parcel is (no tokens). A new number is asked at once (from addParcel); after that the carrier's own report sets the next check:
// out for delivery = every 2 hours, delivery day = every 2 hours, delayed = every 4 hours, label only or nothing moved = tomorrow, moving = every 6 hours.
// Parcels that belong to an order are followed by the orders check, so they are skipped here. A parcel in Dead letter is looked up too, but stays there.
function plan(r, p, first) {
  const today = new Date().toISOString().slice(0, 10);
  if (r.status === 'out') return { m: 120, n: 'out for delivery: again in 2 hours' };
  if (r.eta && String(r.eta).slice(0, 10) <= today) return { m: 120, n: 'delivery day: again in 2 hours' };
  if (r.status === 'delayed') return { m: 240, n: 'delayed or exception: again in 4 hours' };
  if (!first && p.status === r.status && p.last_scan && p.last_scan === r.last_scan) return { m: 1440, n: 'nothing moved: tomorrow' };
  if (r.status === 'created') return { m: 1440, n: 'label only, carrier has not picked it up: tomorrow' };
  return { m: 360, n: 'moving: again in 6 hours' };
}
export async function trackOne(sql, p) {
  if (!process.env.AFTERSHIP_API_KEY) return { ok: false, reason: 'nokey' };
  const r = await aftershipLookup(p.tracking, p.carrier || '');
  if (!r.ok) return r;
  if (!r.found) {
    const young = Date.now() - new Date(p.created_at || Date.now()).getTime() < 2 * 86400000;
    await sql`update parcels set checked_at = now(), next_check = now() + make_interval(mins => ${young ? 180 : 1440}), next_note = ${young ? 'carrier does not know it yet: again in 3 hours' : 'carrier does not know it: tomorrow'} where id = ${p.id}`;
    await logEvent(sql, p.id, 'tracking', 'asked', 'carrier does not know this number yet');
    return { ok: true, found: false };
  }
  const del = r.status === 'delivered';
  const pl = plan(r, p, !p.checked_at);
  await sql`update parcels set status = ${r.status}, eta = ${r.eta}, last_scan = ${r.last_scan}, steps = ${r.steps ? JSON.stringify(r.steps) : null}::jsonb, carrier = coalesce(${r.carrier}, carrier), box = ${p.box === 'dead' ? 'dead' : del ? 'delivered' : 'transit'}, delivered_at = ${del ? new Date().toISOString() : null}, checked_at = now(), next_check = ${del ? null : new Date(Date.now() + pl.m * 60000).toISOString()}, next_note = ${del ? 'delivered: no more checks' : pl.n}, updated_at = now() where id = ${p.id}`;
  if (r.status && r.status !== p.status) { try { const [c] = await sql`select job, element_id from parcels where id = ${p.id}`; if (c) await cardAlert(sql, c.job, c.element_id, 'status', (r.carrier || p.carrier || 'Parcel') + ' ' + p.tracking + ': ' + (LBL[r.status] || r.status) + (r.last_scan ? ' (' + r.last_scan + ')' : '')); } catch (e) { /* optional */ } }
  await logEvent(sql, p.id, 'tracking', del ? 'delivered' : 'asked', (r.status || '') + (r.last_scan ? ' · ' + r.last_scan : '') + (del ? '' : ' · ' + pl.n));
  return { ok: true, found: true };
}
export async function trackParcels(limit = 8) {
  if (!process.env.AFTERSHIP_API_KEY) return { ok: true, skipped: 'no key' };
  const sql = await parcelsDb();
  const rows = await sql`select id, tracking, carrier, box, status, last_scan, checked_at, created_at from parcels where box in ('transit', 'dead') and order_id is null and coalesce(status, '') <> 'delivered' and (next_check is not null and next_check <= now() or next_check is null and (checked_at is null or checked_at < now() - interval '3 hours')) and created_at > now() - interval '60 days' order by checked_at nulls first, id limit ${limit}`;
  let looked = 0, found = 0;
  for (const p of rows) {
    const r = await trackOne(sql, p);
    if (!r.ok) { if (r.reason === 'badkey' || r.reason === 'limit' || r.reason === 'nokey') break; continue; }
    looked++; if (r.found) found++;
  }
  return { ok: true, looked, found };
}
