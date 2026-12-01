import { currentUser, isAdmin } from '../../../../lib/user';
import { db } from '../../../../lib/db';
import { getCc, cleanEmails } from '../../../../lib/mail';
export const dynamic = 'force-dynamic';
const no = () => Response.json({ error: 'Admins only' }, { status: 403 });
// Admins only. Cc list of site emails: one default row plus one row per project.
export async function GET() {
  if (!isAdmin(await currentUser())) return no();
  return Response.json({ cc: await getCc(await db()) });
}
export async function PUT(req) {
  if (!isAdmin(await currentUser())) return no();
  const b = await req.json().catch(() => ({}));
  const jobs = {};
  for (const [k, l] of Object.entries((b.cc && b.cc.jobs) || {})) { const e = cleanEmails(l); if (e.length && String(k).length < 120) jobs[k] = e; }
  const v = { default: cleanEmails(b.cc && b.cc.default), jobs };
  const sql = await db();
  await sql`insert into settings(key, value) values('mailcc', ${JSON.stringify(v)}::jsonb) on conflict (key) do update set value = excluded.value`;
  return Response.json({ ok: true, cc: v });
}
