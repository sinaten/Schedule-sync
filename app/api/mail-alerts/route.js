import { currentUser, canJob } from '../../../lib/user';
import { mailDb } from '../../../lib/mail';
import { issuesDb } from '../../../lib/issues';
import { issueLabeler } from '../../../lib/ids';
import { deadCount } from '../../../lib/parcels';
import { canEdit, isAdmin } from '../../../lib/user';
import { db } from '../../../lib/db';
export const dynamic = 'force-dynamic';
const no = () => Response.json({ error: 'No access' }, { status: 403 });
let rd;
async function readsDb() {
  const sql = await mailDb();
  rd ??= sql`create table if not exists mail_reads(username text not null, mail_id int not null, primary key(username, mail_id))`;
  await rd;
  return sql;
}
// The bell: emails that came back for cards of projects this person can open and that they have not seen yet (warnings first).
export async function GET() {
  const u = await currentUser();
  if (!u) return no();
  const sql = await readsDb();
  const me = u.name || '';
  const rows = await sql`select m.id, m.job, m.element_id, m.from_addr, m.summary, m.alert, m.created_at from issue_mails m where m.dir = 'in' and m.created_at > now() - interval '30 days' and not exists (select 1 from mail_reads r where r.username = ${me} and r.mail_id = m.id) order by m.alert desc, m.created_at desc limit 60`;
  const ok = rows.filter((r) => canJob(u, r.job)).slice(0, 25);
  let items = ok.map((r) => ({ id: r.id, job: r.job, element: r.element_id, from: r.from_addr, summary: r.summary, alert: r.alert, at: r.created_at, label: '' }));
  if (items.length) {
    try {
      await issuesDb();
      const lab = await issueLabeler(sql);
      for (const it of items) { const [i] = await sql`select no from issues where job = ${it.job} and element_id = ${it.element}`; if (i && i.no) it.label = lab(it.job)(i.no); }
    } catch (e) { /* labels are optional */ }
  }
  let parcels = 0;
  try { if (canEdit(u)) parcels = await deadCount(); } catch (e) { /* optional */ }
  let inspector = 0;
  try { if (isAdmin(u)) { const [r] = await (await db())`select value from settings where key = 'inspector:last'`; inspector = r && r.value && Array.isArray(r.value.findings) ? r.value.findings.length : 0; } } catch (e) { /* optional */ }
  return Response.json({ count: items.length + (parcels ? 1 : 0) + (inspector ? 1 : 0), items, parcels, inspector });
}
// POST { all: true } or { job, element }: mark emails as seen by this person.
export async function POST(req) {
  const u = await currentUser();
  if (!u) return no();
  const b = await req.json().catch(() => ({}));
  const sql = await readsDb();
  const me = u.name || '';
  const rows = b.all ? await sql`select id, job from issue_mails where dir = 'in'` : await sql`select id, job from issue_mails where dir = 'in' and job = ${String(b.job || '')} and element_id = ${String(b.element || '')}`;
  for (const r of rows) { if (canJob(u, r.job)) await sql`insert into mail_reads(username, mail_id) values(${me}, ${r.id}) on conflict do nothing`; }
  return Response.json({ ok: true });
}
