import { currentUser, canEdit, isAdmin } from '../../../lib/user';
import { parcelsDb, addParcel, detect, logEvent, deadCount } from '../../../lib/parcels';
export const dynamic = 'force-dynamic';
const no = () => Response.json({ error: 'Admins only' }, { status: 403 });
// Admin > Box. GET ?box=dead|transit|delivered|history[&events=ID]. POST { number, job? } adds a number by hand.
// PATCH { id, action: 'attach' (job, order_id?) | 'reject' | 'receiver' (receiver) }.
export async function GET(req) {
  const u = await currentUser();
  const url = new URL(req.url);
  if (url.searchParams.get('count')) { if (!canEdit(u)) return Response.json({ count: 0 }); return Response.json({ count: await deadCount() }); }
  if (!isAdmin(u)) return no();
  const sql = await parcelsDb();
  if (url.searchParams.get('last')) { const [r] = await sql`select value from settings where key = 'parcels:lastscan'`; return Response.json({ last: (r && r.value) || null, key: !!process.env.AFTERSHIP_API_KEY }); }
  const ev = parseInt(url.searchParams.get('events'), 10);
  if (ev) return Response.json({ events: await sql`select at, who, what, note from parcel_events where parcel_id = ${ev} order by at desc, id desc` });
  const g = (k) => String(url.searchParams.get(k) || '').slice(0, 80);
  const box = ['dead', 'transit', 'delivered', 'history'].includes(g('box')) ? g('box') : 'dead';
  const q = g('q'), from = g('from'), to = g('to'), by = g('by'), car = g('carrier'), job = g('job'), st = g('status'), rc = g('receiver'), hb = box === 'history' ? g('hbox') : '';
  const rows = await sql`select id, pk, label, qr_token, ref, tracking, carrier, job, order_id, element_id, box, status, source, found_by, eta, last_scan, delivered_at, receiver, created_at, steps, checked_at, next_check, next_note, gone_at, gone_note from parcels
    where (box = ${box} or ${box} = 'history')
    and (${hb} = '' or box = ${hb})
    and (${q} = '' or tracking ilike '%' || ${q} || '%' or pk ilike '%' || ${q} || '%' or coalesce(job, '') ilike '%' || ${q} || '%' or coalesce(order_id::text, '') = ${q})
    and (nullif(${from}, '') is null or (case when ${box} = 'delivered' then coalesce(delivered_at, created_at) else created_at end) >= nullif(${from}, '')::date)
    and (nullif(${to}, '') is null or (case when ${box} = 'delivered' then coalesce(delivered_at, created_at) else created_at end) < nullif(${to}, '')::date + 1)
    and (${by} = '' or found_by = ${by}) and (${car} = '' or carrier = ${car}) and (${job} = '' or job = ${job}) and (${st} = '' or status = ${st}) and (${rc} = '' or receiver = ${rc})
    order by created_at desc, id desc limit 300`;
  const opt = await sql`select distinct found_by, carrier, job, status, receiver from parcels where (box = ${box} or ${box} = 'history')`;
  const u1 = (k) => [...new Set(opt.map((x) => x[k]).filter(Boolean))].sort();
  const j1 = await sql`select distinct job from sections where job is not null`.catch(() => []);
  const j2 = await sql`select distinct job from orders`.catch(() => []);
  const jobs = [...new Set([...j1, ...j2].map((x) => x.job).filter(Boolean))].sort();
  const orders = box === 'dead' ? await sql`select id, job, title from orders order by id desc limit 300`.catch(() => []) : [];
  return Response.json({ rows, jobs, orders, options: { by: u1('found_by'), carrier: u1('carrier'), job: u1('job'), status: u1('status'), receiver: u1('receiver') } });
}
export async function POST(req) {
  const u = await currentUser();
  if (!isAdmin(u)) return no();
  const b = await req.json().catch(() => ({}));
  const d = detect(String(b.number || ''))[0];
  if (!d) return Response.json({ error: 'That is not a valid UPS, FedEx, USPS or DHL number.' }, { status: 400 });
  const r = await addParcel({ number: d.number, carrier: d.carrier, job: String(b.job || ''), source: 'by hand', who: u.name || 'admin' });
  return Response.json({ ok: true, ...r });
}
export async function PATCH(req) {
  const u = await currentUser();
  if (!isAdmin(u)) return no();
  const b = await req.json().catch(() => ({}));
  const id = parseInt(b.id, 10);
  if (!id) return Response.json({ error: 'No id' }, { status: 400 });
  const sql = await parcelsDb();
  const who = u.name || 'admin';
  if (b.action === 'attach') {
    const job = String(b.job || '').slice(0, 80);
    if (!job) return Response.json({ error: 'Choose a project.' }, { status: 400 });
    const oid = parseInt(b.order_id, 10) || null;
    const [p] = await sql`select tracking from parcels where id = ${id}`;
    if (!p) return Response.json({ error: 'Not found' }, { status: 404 });
    await sql`update parcels set job = ${job}, order_id = ${oid}, box = 'transit', updated_at = now() where id = ${id}`;
    if (oid) await sql`update orders set tracking = ${p.tracking}, status = 'unknown', checked_at = null where id = ${oid} and job = ${job} and (tracking is null or tracking = '')`.catch(() => {});
    await logEvent(sql, id, who, 'attached', 'project ' + job + (oid ? ' · order ' + oid : ''));
  } else if (b.action === 'reject') {
    await sql`update parcels set box = 'rejected', updated_at = now() where id = ${id}`;
    await logEvent(sql, id, who, 'rejected', '');
  } else if (b.action === 'receiver') {
    const rc = String(b.receiver || '').slice(0, 120);
    await sql`update parcels set receiver = ${rc || null}, updated_at = now() where id = ${id}`;
    await logEvent(sql, id, who, 'receiver', rc);
  } else return Response.json({ error: 'Unknown action' }, { status: 400 });
  return Response.json({ ok: true });
}
