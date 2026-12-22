import { currentUser, isAdmin } from '../../../lib/user';
import { db } from '../../../lib/db';
import { REG, findIn, inspect, saveLast } from '../../../lib/siteregistry';
import { skipCron } from '../../../lib/appid';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Site Inspector. READ ONLY: it reports; it never changes a setting and never stops any work.
// GET ?q=words : "is there already a setting for this?" (admin). GET (cron secret): the daily check. GET : the last result (admin).
// POST {} : run the check now (admin, no tokens). POST {claude:true} : Claude looks for subtle conflicts (admin, only when pressed).
async function last(sql) { const [r] = await sql`select value from settings where key = 'inspector:last'`; return (r && r.value) || { at: null, findings: [] }; }
export async function GET(req) {
  const skipped = skipCron(req); if (skipped) return skipped;
  const sec = process.env.CRON_SECRET;
  const sql = await db();
  if (sec && req.headers.get('authorization') === 'Bearer ' + sec) { const f = await inspect(); await saveLast(sql, f); return Response.json({ ok: true, n: f.length }); }
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const q = new URL(req.url).searchParams.get('q');
  if (q) return Response.json({ matches: findIn(q) });
  return Response.json({ ...(await last(sql)), count: REG.length });
}
export async function POST(req) {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const sql = await db();
  if (!b.claude) { const f = await inspect(); await saveLast(sql, f); return Response.json({ at: new Date().toISOString(), findings: f, count: REG.length }); }
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ error: 'No ANTHROPIC_API_KEY in Vercel' }, { status: 400 });
  const list = REG.map((e) => '- ' + e.name + ' [' + e.where + '] job: ' + e.topic).join('\n');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.INSPECTOR_MODEL || 'claude-haiku-5-5', max_tokens: 700, messages: [{ role: 'user', content: 'Here is the list of settings of a construction site-inspection website, with where each one lives and the job it does.\n' + list + '\n\nLook only for real conflicts: two settings that could give two different answers to the same question, or a setting that seems to be in the wrong place. Do not invent problems. Answer with a short list, one line per finding, or the single line "No conflicts found".' }] }),
  });
  if (!r.ok) return Response.json({ error: r.status === 429 || r.status === 402 ? 'Claude limit or credit' : 'Claude error' }, { status: 502 });
  const j = await r.json();
  const text = (Array.isArray(j.content) ? j.content : []).filter((x) => x.type === 'text').map((x) => x.text).join('\n').slice(0, 2000);
  return Response.json({ claude: text });
}
