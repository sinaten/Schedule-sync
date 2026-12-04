import { findTracking } from 'ts-tracking-number';
import { db } from './db';
import { assignLabel } from './numbers';
let ready;
// Parcels (Admin > Box). Every parcel has its own unique id (PK-000123) and a token for a QR sticker later.
// box: 'dead' (number found, no project yet) | 'transit' | 'delivered' | 'rejected'
export async function parcelsDb() {
  const sql = await db();
  ready ??= (async () => {
    await sql`create sequence if not exists parcel_no_seq`;
    await sql`create table if not exists parcels(id serial primary key, pk text unique, qr_token text unique, tracking text not null, carrier text, job text, order_id int, element_id text, box text not null default 'dead', status text, source text, found_by text, eta text, last_scan text, delivered_at timestamptz, receiver text, created_at timestamptz default now(), updated_at timestamptz default now())`;
    await sql`alter table parcels add column if not exists ref text`;
    await sql`alter table parcels add column if not exists label text`;
    await sql`alter table parcels add column if not exists steps jsonb`;
    await sql`alter table parcels add column if not exists checked_at timestamptz`;
    await sql`alter table parcels add column if not exists next_check timestamptz`;
    await sql`alter table parcels add column if not exists next_note text`;
    await sql`alter table parcels add column if not exists gone_at timestamptz`;
    await sql`alter table parcels add column if not exists gone_note text`;
    await sql`alter table parcels add column if not exists src_path text`;
    await sql`create unique index if not exists parcels_tracking_job on parcels(tracking, coalesce(job, ''))`;
    await sql`create table if not exists parcel_events(id serial primary key, parcel_id int not null, at timestamptz default now(), who text, what text not null, note text)`;
  })();
  await ready;
  return sql;
}
const CAR = { ups: 'UPS', fedex: 'FedEx', usps: 'USPS', dhl: 'DHL' };
// Tracking numbers in a text, checked with the carrier's own check digit. Only UPS, FedEx, USPS, DHL.
export function detect(text) {
  let found = [];
  try {
    const T = String(text || '').slice(0, 20000);
    found = findTracking(T);
    // the library misses numbers written next to each other (space or new line only): also look line by line, token by token, and in groups of 2-4 tokens ("3000 9978 2735")
    const toks = T.split(/[\s,;|]+/).filter(Boolean);
    const extra = [...T.split(/\n/), ...toks];
    for (let i = 0; i < toks.length; i++) for (let k = 2; k <= 4 && i + k <= toks.length; k++) if (toks.slice(i, i + k).every((x) => /^[0-9A-Za-z]{2,6}$/.test(x))) extra.push(toks.slice(i, i + k).join(' '));
    for (const e of extra.slice(0, 4000)) { try { found = found.concat(findTracking(e)); } catch (x) { /* skip */ } }
  } catch (e) { return []; }
  const out = [];
  for (const f of found) {
    const code = f.courier && f.courier.code;
    if (!CAR[code]) continue;
    const n = String(f.trackingNumber || '').replace(/\s/g, '').toUpperCase();
    if (!n || out.some((o) => o.number === n)) continue;
    out.push({ number: n, carrier: CAR[code] });
  }
  return out.filter((o) => !out.some((p) => p !== o && p.number.length > o.number.length && p.number.includes(o.number)));
}
export async function logEvent(sql, id, who, what, note) {
  await sql`insert into parcel_events(parcel_id, who, what, note) values(${id}, ${who || ''}, ${what}, ${note || null})`;
}
// Adds a number unless it already exists. job '' = unknown project -> Dead letter. Returns { id, pk, created }.
export async function addParcel({ number, carrier, job = '', order_id = null, element_id = null, source = '', who = '', ref = '' }) {
  const sql = await parcelsDb();
  const j = String(job || '');
  const [ex] = await sql`select id, pk from parcels where tracking = ${number} and coalesce(job, '') = ${j}`;
  if (ex) return { id: ex.id, pk: ex.pk, created: false };
  // the same number already placed in a project: no new dead letter
  if (!j) { const [pl] = await sql`select id, pk from parcels where tracking = ${number} limit 1`; if (pl) return { id: pl.id, pk: pl.pk, created: false }; }
  const [{ n }] = await sql`select nextval('parcel_no_seq') as n`;
  const pk = 'PK-' + String(n).padStart(6, '0');
  const tok = Array.from(crypto.getRandomValues(new Uint8Array(12))).map((b) => b.toString(16).padStart(2, '0')).join('');
  const box = j ? 'transit' : 'dead';
  const [r] = await sql`insert into parcels(pk, qr_token, tracking, carrier, job, order_id, element_id, box, source, found_by, ref) values(${pk}, ${tok}, ${number}, ${carrier || null}, ${j || null}, ${order_id}, ${element_id}, ${box}, ${source}, ${who}, ${ref || null}) returning id`;
  if (j && element_id) await assignLabel(sql, r.id);
  await logEvent(sql, r.id, who, 'found', source + (ref ? ' · ' + ref : '') + (j ? ' · project ' + j : ' · no project yet'));
  // every new number is asked from the carrier at once (AfterShip, no tokens); the next check time comes from what the carrier says
  { try { const { trackOne } = await import('./parceltrack'); await Promise.race([trackOne(sql, { id: r.id, tracking: number, carrier: carrier || '', box, status: null, last_scan: null, created_at: new Date() }), new Promise((res) => setTimeout(res, 9000))]); } catch (e) { /* never block */ } }
  return { id: r.id, pk, created: true };
}
export async function addFromText(text, ctx) {
  const res = [];
  for (const d of detect(text)) { try { res.push(await addParcel({ ...ctx, number: d.number, carrier: d.carrier })); } catch (e) { /* never block the caller */ } }
  return res;
}
// Number of numbers that wait for a project.
export async function deadCount() {
  const sql = await parcelsDb();
  const [r] = await sql`select count(*)::int as c from parcels where box = 'dead'`;
  return r.c;
}
// Keeps the parcel of an order in step with the order (number added, status checked). Never throws.
export async function syncParcel({ job, tracking, order_id = null, carrier = '', status = '', eta = null, last_scan = null, who = '' }) {
  try {
    const t = String(tracking || '').replace(/[\s-]/g, '').toUpperCase();
    if (!t || !job) return;
    const sql = await parcelsDb();
    let [p] = await sql`select id, box from parcels where tracking = ${t} and job = ${job}`;
    if (!p) {
      const [d] = await sql`select id from parcels where tracking = ${t} and job is null limit 1`;
      if (d) { await sql`update parcels set job = ${job}, order_id = ${order_id}, box = 'transit', updated_at = now() where id = ${d.id}`; await logEvent(sql, d.id, who, 'attached', 'project ' + job); p = { id: d.id, box: 'transit' }; }
      else { const a = await addParcel({ number: t, carrier, job, order_id, source: 'order', who }); p = { id: a.id, box: 'transit' }; }
    }
    if (order_id) await sql`update parcels set order_id = ${order_id} where id = ${p.id} and order_id is null`;
    if (order_id) {
      const [o] = await sql`select elements from orders where id = ${order_id}`.catch(() => []);
      const el = o && o.elements ? String(o.elements).split(',')[0].trim() : '';
      if (el) { await sql`update parcels set element_id = ${el} where id = ${p.id} and element_id is null`; await assignLabel(sql, p.id); }
    }
    if (!status) return;
    const del = status === 'delivered';
    await sql`update parcels set status = ${status}, eta = ${eta}, last_scan = ${last_scan}, carrier = coalesce(${carrier || null}, carrier), box = ${del ? 'delivered' : 'transit'}, delivered_at = ${del ? new Date().toISOString() : null}, updated_at = now() where id = ${p.id} and box in ('transit', 'delivered')`;
    if (del && p.box !== 'delivered') await logEvent(sql, p.id, who || 'tracking', 'delivered', last_scan || '');
  } catch (e) { /* optional */ }
}
