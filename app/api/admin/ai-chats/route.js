import { currentUser, isAdmin } from '../../../../lib/user';
import { chatsDb } from '../../../../lib/aichats';
export const dynamic = 'force-dynamic';
const no = () => Response.json({ error: 'Admins only' }, { status: 403 });
// Admins only. GET = the conversations; GET ?sid= = one conversation. DELETE ?sid= = one conversation, DELETE ?all=1 = every one.
export async function GET(req) {
  if (!isAdmin(await currentUser())) return no();
  const sql = await chatsDb();
  const sid = new URL(req.url).searchParams.get('sid');
  if (sid) return Response.json({ lines: await sql`select role, content, created_at from ai_chats where sid = ${sid} order by id limit 400` });
  const rows = await sql`select sid, max(username) as username, max(job) as job, max(issue_card) as card, count(*)::int as n, min(created_at) as started, max(created_at) as last from ai_chats group by sid order by max(created_at) desc limit 200`;
  return Response.json({ chats: rows });
}
export async function DELETE(req) {
  if (!isAdmin(await currentUser())) return no();
  const p = new URL(req.url).searchParams;
  const sql = await chatsDb();
  if (p.get('all') === '1') { await sql`delete from ai_chats`; return Response.json({ ok: true }); }
  const sid = p.get('sid');
  if (!sid) return Response.json({ error: 'Which one?' }, { status: 400 });
  await sql`delete from ai_chats where sid = ${sid}`;
  return Response.json({ ok: true });
}
