import { currentUser, canJob, canEdit } from '../../../lib/user';
import { db } from '../../../lib/db';
import { labelsFor } from '../../../lib/numbers';
import { parcelsDb, logEvent } from '../../../lib/parcels';
export const dynamic = 'force-dynamic';
// GET ?job=&element=: every number of one card and what it is.
export async function GET(req) {
  const u = await currentUser();
  const p = new URL(req.url).searchParams;
  const job = p.get('job') || '', el = p.get('element') || '';
  if (!u || !job || !el || !canJob(u, job)) return Response.json({ error: 'No access' }, { status: 403 });
  const sql = await parcelsDb();
  const l = await labelsFor(sql, job, el);
  const [ap] = await sql`select no, job_no from action_plans where job = ${job} and element_id = ${el}`.catch(() => []);
  const parcels = await sql`select id, order_id, pk, label, tracking, carrier, status, box, eta, last_scan, steps, gone_at, gone_note from parcels where job = ${job} and (element_id = ${el} or order_id in (select id from orders where job = ${job} and (',' || replace(coalesce(elements, ''), ' ', '') || ',') like ${'%,' + el + ',%'})) and box <> 'rejected' order by created_at, id`.catch(() => []);
  return Response.json({ issue: l.issue, plan: l.plan, element: el, jobNo: (ap && ap.job_no) || '', parcels });
}
// POST { id, job }: a person confirms that a parcel is a mistake (its source was removed): it leaves the card and the Box (kept in history as rejected).
export async function POST(req) {
  const u = await currentUser();
  const b = await req.json().catch(() => ({}));
  const sql = await parcelsDb();
  const [p] = await sql`select id, job, order_id, tracking from parcels where id = ${Number(b.id) || 0}`;
  if (!u || !p || !canJob(u, p.job) || !canEdit(u) || p.order_id) return Response.json({ error: 'No access' }, { status: 403 });
  await sql`update parcels set box = 'rejected', updated_at = now() where id = ${p.id}`;
  await logEvent(sql, p.id, u.name || '', 'rejected', 'removed from the card by a person');
  return Response.json({ ok: true });
}
