import { db } from '../../../../lib/db';
import { currentUser, canJob, canEdit } from '../../../../lib/user';
export const dynamic = 'force-dynamic';
// Tick a maintenance item for a project (what the person asked Sina to do). Admins and editors who may use the project.
export async function POST(req) {
  const u = await currentUser();
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || ''), job = String(b.job || '').slice(0, 120);
  if (!u || !canEdit(u) || !canJob(u, job) || !job) return Response.json({ error: 'Only an admin or editor of this project can do that' }, { status: 403 });
  if (!/^[a-f0-9]{32}$/.test(id)) return Response.json({ error: 'No item' }, { status: 404 });
  const sql = await db();
  const [r] = await sql`select value from settings where key = ${'maint:' + id}`;
  if (!r) return Response.json({ error: 'No item' }, { status: 404 });
  const v = { ...r.value, projects: [...new Set([...(r.value.projects || []), job])] };
  await sql`update settings set value = ${JSON.stringify(v)}::jsonb where key = ${'maint:' + id}`;
  return Response.json({ ok: true });
}
