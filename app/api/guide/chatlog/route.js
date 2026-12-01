import { currentUser } from '../../../../lib/user';
import { chatsDb } from '../../../../lib/aichats';
export const dynamic = 'force-dynamic';
const no = () => Response.json({ error: 'No access' }, { status: 403 });
const sidOk = (s) => /^[A-Za-z0-9_-]{6,40}$/.test(String(s || ''));
const nm = (u) => (u && u.name) || 'admin';
const hits = new Map();
// POST { sid, job, lines:[{role, content}] } adds lines. POST { sid, link:{element, card} } ties the conversation to its saved issue card.
// GET ?sid= gives the lines of THIS person's conversation (for the manager when the voice restarts).
export async function POST(req) {
  const u = await currentUser(); if (!u) return no();
  const b = await req.json().catch(() => ({}));
  if (!sidOk(b.sid)) return Response.json({ error: 'Bad id' }, { status: 400 });
  const k = nm(u), t = Date.now(); const h = (hits.get(k) || []).filter((x) => t - x < 60000);
  if (h.length > 120) return Response.json({ error: 'Slow down' }, { status: 429 });
  h.push(t); hits.set(k, h);
  const sql = await chatsDb();
  if (b.link) {
    await sql`update ai_chats set issue_el = ${String(b.link.element || '').slice(0, 60)}, issue_card = ${String(b.link.card || '').slice(0, 40)} where sid = ${b.sid} and username = ${nm(u)}`;
    return Response.json({ ok: true });
  }
  const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 20).filter((x) => x && ['user', 'assistant', 'draft'].includes(x.role) && String(x.content || '').trim());
  for (const x of lines) await sql`insert into ai_chats(sid, username, job, role, content) values(${b.sid}, ${nm(u)}, ${String(b.job || '').slice(0, 120)}, ${x.role}, ${String(x.content).slice(0, 2500)})`;
  // old unfinished conversations (not tied to a card) are removed after 90 days
  if (Math.random() < 0.02) await sql`delete from ai_chats where created_at < now() - interval '90 days' and sid not in (select sid from ai_chats where issue_card is not null)`;
  return Response.json({ ok: true });
}
export async function GET(req) {
  const u = await currentUser(); if (!u) return no();
  const sid = new URL(req.url).searchParams.get('sid');
  if (!sidOk(sid)) return Response.json({ lines: [] });
  const sql = await chatsDb();
  const rows = await sql`select role, content from ai_chats where sid = ${sid} and username = ${nm(u)} order by id desc limit 80`;
  return Response.json({ lines: rows.reverse() });
}
