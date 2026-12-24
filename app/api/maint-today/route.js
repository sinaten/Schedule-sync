import { db } from '../../../lib/db';
import { currentUser, isAdmin } from '../../../lib/user';
export const dynamic = 'force-dynamic';
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const key = (name) => 'maint-today:' + name;
// GET: today's job of the signed-in person (set by an admin), plus, for admins, the list of people.
// POST (admin) { username, machine, title, place } sets the job; { username, clear: true } removes it.
export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: 'Login required' }, { status: 401 });
  const sql = await db();
  const [r] = await sql`select value from settings where key = ${key(u.name || u.username || '')}`;
  const out = { job: r ? r.value : null, admin: isAdmin(u) };
  if (out.admin) out.users = (await sql`select username from users order by username`).map((x) => x.username);
  return Response.json(out);
}
export async function POST(req) {
  const u = await currentUser();
  if (!isAdmin(u)) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const name = str(b.username, 80);
  if (!name) return Response.json({ error: 'Choose a person' }, { status: 400 });
  const sql = await db();
  if (b.clear) { await sql`delete from settings where key = ${key(name)}`; return Response.json({ ok: true }); }
  const v = { machine: str(b.machine, 80), title: str(b.title, 120), place: str(b.place, 120), by: u.name || '', at: new Date().toISOString() };
  if (!v.title) return Response.json({ error: 'Write the job' }, { status: 400 });
  await sql`insert into settings(key, value) values(${key(name)}, ${JSON.stringify(v)}::jsonb) on conflict (key) do update set value = excluded.value`;
  return Response.json({ ok: true });
}
