import { currentUser, canJob } from '../../../lib/user';
import { db } from '../../../lib/db';
import { alertsDb } from '../../../lib/cardalerts';
export const dynamic = 'force-dynamic';
// GET ?job=&element= : changes on one card (newest first) and which are new for this person. POST {job, element} : mark them seen.
async function ctx(req, body) {
  const u = await currentUser();
  const p = new URL(req.url).searchParams;
  const job = body ? String(body.job || '') : p.get('job') || '', el = body ? String(body.element || '') : p.get('element') || '';
  if (!u || !job || !el || !canJob(u, job)) return null;
  const sql = await db();
  await alertsDb(sql);
  return { u, sql, job, el };
}
export async function GET(req) {
  const c = await ctx(req);
  if (!c) return Response.json({ error: 'No access' }, { status: 403 });
  const me = c.u.name || '';
  const items = await c.sql`select a.id, a.kind, a.text, a.at, not exists (select 1 from card_alert_reads r where r.alert_id = a.id and r.username = ${me}) as fresh from card_alerts a where a.job = ${c.job} and a.element_id = ${c.el} and a.at > now() - interval '30 days' order by a.id desc limit 15`;
  return Response.json({ items, unread: items.filter((x) => x.fresh).length });
}
export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const c = await ctx(req, b);
  if (!c) return Response.json({ error: 'No access' }, { status: 403 });
  await c.sql`insert into card_alert_reads(username, alert_id) select ${c.u.name || ''}, id from card_alerts where job = ${c.job} and element_id = ${c.el} on conflict do nothing`;
  return Response.json({ ok: true });
}
