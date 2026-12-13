import { currentUser, isAdmin } from '../../../../lib/user';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Admin > Maintenance: the AI proposes other words (synonyms) for a model in English, Persian and Spanish. Nothing is saved here; the person ticks the ones to keep.
export async function POST(req) {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').slice(0, 120), model = parseInt(b.model, 10) || 0;
  const steps = (Array.isArray(b.steps) ? b.steps : []).slice(0, 30).map((x) => String(x || '').slice(0, 300)).join('\n');
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ error: 'No AI key on the server (ANTHROPIC_API_KEY)' }, { status: 400 });
  const prompt = 'A maintenance training item is called "' + name + '". Model ' + model + ' of it has these steps:\n' + steps + '\n\nList the other words people may say to mean this equipment or its main parts (synonyms, short names, how a technician would call it), in English, Persian and Spanish. Short words or short phrases only, 4 to 8 per language, no explanations. Answer with ONE JSON object and nothing else: {"en":["..."],"fa":["..."],"es":["..."]}';
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: process.env.LABEL_MODEL || 'claude-haiku-5-5', max_tokens: 600, messages: [{ role: 'user', content: prompt }] }) }).catch(() => null);
  if (!r || !r.ok) return Response.json({ error: 'The AI could not answer now' }, { status: 502 });
  const j = await r.json().catch(() => ({}));
  const text = (Array.isArray(j.content) ? j.content : []).filter((x) => x.type === 'text').map((x) => x.text).join('\n');
  const m = text.match(/\{[\s\S]*\}/);
  try { const o = JSON.parse(m[0]); const cl = (a) => (Array.isArray(a) ? a : []).map((x) => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 12); return Response.json({ ok: true, words: { en: cl(o.en), fa: cl(o.fa), es: cl(o.es) } }); } catch (e) { return Response.json({ error: 'The AI answer was not readable' }, { status: 502 }); }
}
