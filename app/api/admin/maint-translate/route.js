import { currentUser, isAdmin } from '../../../../lib/user';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Admin > Maintenance: translates one step text from the source language into the other languages. Nothing is saved here.
const NAMES = { fa: 'Persian (Farsi)', en: 'English', es: 'Spanish', zh: 'Chinese', ar: 'Arabic', fr: 'French', de: 'German', tr: 'Turkish', hi: 'Hindi', pt: 'Portuguese', ru: 'Russian' };
export async function POST(req) {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const from = NAMES[b.from] ? b.from : 'fa';
  const to = (Array.isArray(b.to) ? b.to : []).filter((k) => NAMES[k] && k !== from).slice(0, 10);
  const text = String(b.text || '').slice(0, 7000);
  if (!to.length || !text.trim()) return Response.json({ ok: true, tr: {} });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ error: 'No AI key on the server (ANTHROPIC_API_KEY)' }, { status: 400 });
  const prompt = 'Translate this maintenance training step from ' + NAMES[from] + ' into: ' + to.map((k) => k + ' = ' + NAMES[k]).join('; ') + '.\n' +
    'Rules: keep every marker exactly as written: (EL 123456), [[M1]], [[P1]], and blanks like ____ . Keep numbers. Keep a calm, clear, short spoken style for a technician. Safety wording must keep its full meaning. Do not add or remove sentences.\n' +
    'Answer ONLY with one JSON object whose keys are the language codes (' + to.join(', ') + ') and whose values are the translations.\n\nTEXT:\n' + text;
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: process.env.LABEL_MODEL || 'claude-haiku-5-5', max_tokens: 4000, messages: [{ role: 'user', content: prompt }] }) }).catch(() => null);
  if (!r || !r.ok) return Response.json({ error: 'The AI could not answer now' }, { status: 502 });
  const j = await r.json().catch(() => ({}));
  const out = (Array.isArray(j.content) ? j.content : []).filter((x) => x.type === 'text').map((x) => x.text).join('\n');
  const m = out.match(/\{[\s\S]*\}/);
  try {
    const o = JSON.parse(m[0]); const tr = {};
    to.forEach((k) => { if (typeof o[k] === 'string' && o[k].trim()) tr[k] = o[k].trim().slice(0, 8000); });
    return Response.json({ ok: true, tr });
  } catch (e) { return Response.json({ error: 'The AI answer could not be read' }, { status: 502 }); }
}
