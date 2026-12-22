import { ordersDb, agentOn } from '../../../../lib/orders';
import { checkTracking } from '../../../../lib/trackagent';
import { syncParcel } from '../../../../lib/parcels';
import { skipCron } from '../../../../lib/appid';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// Once a day (Vercel cron): every order with a tracking number that is not delivered yet (made in the last 60 days) is looked up again.
// Only Vercel's cron may call it: it sends "Authorization: Bearer <CRON_SECRET>". Without CRON_SECRET set in Vercel nothing runs.
export async function GET(req) {
  const skipped = skipCron(req); if (skipped) return skipped;
  const sec = process.env.CRON_SECRET;
  if (!sec || req.headers.get('authorization') !== 'Bearer ' + sec) return Response.json({ error: 'No access' }, { status: 401 });
  const sql = await ordersDb();
  const claudeOk = await agentOn(sql);
  if (!claudeOk && !process.env.AFTERSHIP_API_KEY) return Response.json({ ok: true, off: true });
  const rows = await sql`select id, job, tracking, carrier from orders where tracking is not null and tracking <> '' and status <> 'delivered' and created_at > now() - interval '60 days' order by checked_at nulls first limit 30`;
  let done = 0, found = 0;
  for (const o of rows) {
    const r = await checkTracking(o.tracking, o.carrier || '', claudeOk);
    if (!r.ok) { if (r.reason === 'nokey' || r.reason === 'badkey' || r.reason === 'limit') break; continue; }
    done++;
    if (r.found) { found++; await sql`update orders set status = ${r.status}, carrier = coalesce(${r.carrier}, carrier), eta = ${r.eta}, last_scan = ${r.last_scan}, checked_at = now() where id = ${o.id}`; }
    else await sql`update orders set checked_at = now() where id = ${o.id}`;
    if (r.found && r.steps) await sql`update orders set steps = ${JSON.stringify(r.steps)}::jsonb where id = ${o.id}`;
    if (r.found) await syncParcel({ job: o.job, tracking: o.tracking, order_id: o.id, carrier: r.carrier || o.carrier || '', status: r.status, eta: r.eta, last_scan: r.last_scan, who: 'tracking' });
  }
  return Response.json({ ok: true, looked: done, found });
}
