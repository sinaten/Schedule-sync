import { parcelsDb, logEvent } from './parcels';
import { aftershipLookup } from './aftership';
// Sorter: asks AfterShip where each parcel is (no tokens) and moves it between In transit and Delivered.
// Parcels that belong to an order are followed by the orders check, so they are skipped here. A parcel in Dead letter is never touched.
export async function trackParcels(limit = 8) {
  if (!process.env.AFTERSHIP_API_KEY) return { ok: true, skipped: 'no key' };
  const sql = await parcelsDb();
  const rows = await sql`select id, tracking, carrier, box, status from parcels where box = 'transit' and job is not null and order_id is null and (checked_at is null or checked_at < now() - interval '3 hours') and created_at > now() - interval '60 days' order by checked_at nulls first, id limit ${limit}`;
  let looked = 0, found = 0;
  for (const p of rows) {
    const r = await aftershipLookup(p.tracking, p.carrier || '');
    if (!r.ok) { if (r.reason === 'badkey' || r.reason === 'limit' || r.reason === 'nokey') break; continue; }
    looked++;
    if (!r.found) { await sql`update parcels set checked_at = now() where id = ${p.id}`; continue; }
    found++;
    const del = r.status === 'delivered';
    await sql`update parcels set status = ${r.status}, eta = ${r.eta}, last_scan = ${r.last_scan}, steps = ${r.steps ? JSON.stringify(r.steps) : null}::jsonb, carrier = coalesce(${r.carrier}, carrier), box = ${del ? 'delivered' : 'transit'}, delivered_at = ${del ? new Date().toISOString() : null}, checked_at = now(), updated_at = now() where id = ${p.id}`;
    if (del) await logEvent(sql, p.id, 'tracking', 'delivered', r.last_scan || '');
  }
  return { ok: true, looked, found };
}
