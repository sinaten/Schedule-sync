import { randomUUID } from 'crypto';
import { db } from '../../../../lib/db';
import { currentUser, isAdmin } from '../../../../lib/user';
import { cleanMaint } from '../../../../lib/maintenance';
export const dynamic = 'force-dynamic';
const no = () => Response.json({ error: 'Admins only' }, { status: 403 });
const okId = (t) => /^[a-f0-9]{32}$/.test(String(t || ''));

// Admins only. GET = all maintenance items (full); PUT { id?, item } = save (new id when none); DELETE ?id= = remove.
export async function GET() {
  if (!isAdmin(await currentUser())) return no();
  const sql = await db();
  const rows = await sql`select key, value from settings where starts_with(key, 'maint:')`;
  const items = rows.map((r) => ({ id: r.key.slice(6), ...r.value })).sort((a, b) => (a.at || 0) - (b.at || 0));
  return Response.json({ items });
}
export async function PUT(req) {
  if (!isAdmin(await currentUser())) return no();
  const b = await req.json().catch(() => ({}));
  const sql = await db();
  let id = String(b.id || '');
  if (id && !okId(id)) return Response.json({ error: 'Bad id' }, { status: 400 });
  let old = null;
  if (id) { const [r] = await sql`select value from settings where key = ${'maint:' + id}`; old = r ? r.value : null; }
  else id = randomUUID().replace(/-/g, '');
  const item = cleanMaint(b.item);
  if (old && old.slug) item.slug = old.slug; // the address base is fixed once saved, so models already published keep working
  const value = { ...item, at: old ? old.at || Date.now() : Date.now() };
  await sql`insert into settings(key, value) values(${'maint:' + id}, ${JSON.stringify(value)}::jsonb) on conflict (key) do update set value = excluded.value`;
  return Response.json({ ok: true, id, item: value });
}
export async function DELETE(req) {
  if (!isAdmin(await currentUser())) return no();
  const id = new URL(req.url).searchParams.get('id');
  if (!okId(id)) return Response.json({ error: 'No item' }, { status: 404 });
  const sql = await db();
  await sql`delete from settings where key = ${'maint:' + id}`;
  return Response.json({ ok: true });
}
