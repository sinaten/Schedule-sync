import { currentUser, canJob } from '../../../lib/user';
import { db } from '../../../lib/db';
import { labelsFor } from '../../../lib/numbers';
import { parcelsDb } from '../../../lib/parcels';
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
  const parcels = await sql`select id, order_id, pk, label, tracking, carrier, status, box, eta, last_scan, steps from parcels where job = ${job} and (element_id = ${el} or order_id in (select id from orders where job = ${job} and (',' || replace(coalesce(elements, ''), ' ', '') || ',') like ${'%,' + el + ',%'})) and box <> 'rejected' order by created_at, id`.catch(() => []);
  return Response.json({ issue: l.issue, plan: l.plan, element: el, jobNo: (ap && ap.job_no) || '', parcels });
}
