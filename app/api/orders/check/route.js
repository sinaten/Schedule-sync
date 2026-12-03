import { currentUser, canJob, canEdit } from '../../../../lib/user';
import { ordersDb, agentOn } from '../../../../lib/orders';
import { checkTracking } from '../../../../lib/trackagent';
import { syncParcel } from '../../../../lib/parcels';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const no = () => Response.json({ error: 'No access' }, { status: 403 });

// POST { job, id }: look the tracking number of one order up now (editors and admins; not more than once in 10 minutes for the same order).
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const job = String(b.job || ''), id = parseInt(b.id, 10);
  const u = await currentUser();
  if (!u || !job || !id || !canJob(u, job) || !canEdit(u)) return no();
  const sql = await ordersDb();
  const claudeOk = await agentOn(sql);
  if (!claudeOk && !process.env.AFTERSHIP_API_KEY) return Response.json({ error: 'The tracking agent is switched off (no tokens are used). An admin can turn it on.' }, { status: 409 });
  const [o] = await sql`select tracking, carrier, checked_at from orders where id = ${id} and job = ${job}`;
  if (!o || !o.tracking) return Response.json({ error: 'No tracking number yet.' }, { status: 400 });
  if (o.checked_at && Date.now() - new Date(o.checked_at).getTime() < 10 * 60 * 1000) return Response.json({ ok: true, skipped: true });
  const r = await checkTracking(o.tracking, o.carrier || '', claudeOk);
  if (!r.ok) return Response.json({ error: r.reason === 'nokey' ? 'Tracking is not connected yet (no tracking key is set in Vercel).' : r.reason === 'badkey' ? 'The tracking key was refused.' : r.reason === 'limit' ? 'The tracking credit or rate limit was reached.' : 'The lookup failed. Try again later.' }, { status: 503 });
  if (r.found) await sql`update orders set status = ${r.status}, carrier = coalesce(${r.carrier}, carrier), eta = ${r.eta}, last_scan = ${r.last_scan}, checked_at = now() where id = ${id} and job = ${job}`;
  else await sql`update orders set checked_at = now() where id = ${id} and job = ${job}`;
  if (r.found && r.steps) await sql`update orders set steps = ${JSON.stringify(r.steps)}::jsonb where id = ${id} and job = ${job}`;
  if (r.found) await syncParcel({ job, tracking: o.tracking, order_id: id, carrier: r.carrier || o.carrier || '', status: r.status, eta: r.eta, last_scan: r.last_scan, who: 'tracking' });
  return Response.json({ ok: true, found: !!r.found });
}
