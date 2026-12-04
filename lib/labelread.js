import { get } from '@vercel/blob';
import { db } from './db';
import { parcelsDb, detect, addParcel, logEvent } from './parcels';
import { assignLabel } from './numbers';
// Eyes of Sina > Label Reader. Reads photos (visits, issue cards, chat files) that nobody has looked at yet, asks Claude (small model) to find a parcel label and read the number,
// checks the carrier check digit with the same library as Postman, and sends the number to the Box. A wrong check digit goes to Dead letter. Never guesses.
// Limits: settings key 'labelreader' { on, old, days, cap }. Photos are read once (table label_reads). The key is ANTHROPIC_API_KEY in Vercel.
const KEY = 'labelreader';
export const DEFAULTS = { on: true, old: true, days: 30, cap: 50 };
export function cleanLR(v) {
  const o = v && typeof v === 'object' ? v : {};
  return { on: o.on !== false, old: o.old !== false, days: Math.min(90, Math.max(1, Math.round(Number(o.days) || DEFAULTS.days))), cap: Math.min(500, Math.max(1, Math.round(Number(o.cap) || DEFAULTS.cap))) };
}
export async function loadLR(sql) {
  const [r] = await sql`select value from settings where key = ${KEY}`;
  return cleanLR(r && r.value);
}
export async function saveLR(sql, v) {
  const c = cleanLR(v);
  await sql`insert into settings(key, value) values(${KEY}, ${JSON.stringify(c)}::jsonb) on conflict (key) do update set value = excluded.value`;
  return c;
}
async function tables(sql) {
  await sql`create table if not exists label_reads(pathname text primary key, src text, job text, element_id text, checked_at timestamptz default now(), result text, tracking text, note text)`;
}
const PROMPT = `Look at this photo. Is a shipping or parcel label visible (FedEx, UPS, USPS, DHL or similar)? If yes, read the tracking number exactly as printed (next to TRK#, Tracking, or under the barcode). Do not guess any digit. If a digit is unclear, leave that number out.
Answer with ONE JSON object and nothing else: {"label": true|false, "numbers": [{"carrier": "FedEx|UPS|USPS|DHL|Other", "number": "digits and letters without spaces"}]}`;
async function askClaude(buf, type) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, reason: 'nokey' };
  const model = process.env.LABEL_MODEL || 'claude-haiku-5-5';
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model, max_tokens: 300, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: type, data: buf.toString('base64') } }, { type: 'text', text: PROMPT }] }] }),
  });
  if (!r.ok) return { ok: false, reason: r.status === 401 ? 'badkey' : r.status === 402 || r.status === 429 ? 'limit' : 'error' };
  const j = await r.json();
  const text = (Array.isArray(j.content) ? j.content : []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return { ok: true, label: false, numbers: [] };
  try { const o = JSON.parse(m[0]); return { ok: true, label: o.label === true, numbers: Array.isArray(o.numbers) ? o.numbers.slice(0, 4) : [] }; } catch (e) { return { ok: true, label: false, numbers: [] }; }
}
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
// One run: at most `limit` photos (and never more than today's cap). Returns counts.
export async function readLabels(limit = 6) {
  const sql = await db();
  await tables(sql);
  await parcelsDb();
  const cfg = await loadLR(sql);
  if (!cfg.on) return { ok: true, off: true };
  const [u] = await sql`select count(*)::int as c from label_reads where checked_at > date_trunc('day', now()) and result in ('label','none','bad')`;
  const room = Math.min(limit, cfg.cap - u.c);
  if (room <= 0) return { ok: true, capped: true, read: 0 };
  // new photos (last 3 days) always; older ones only while the one-time old-photo scan is on
  const days = cfg.old ? cfg.days : 3;
  let rows = [];
  try {
    rows = await sql`
      select * from (
        select ii.pathname, 'issue' as src, ii.job, ii.element_id, ii.content_type, ii.created_at from issue_items ii where ii.pathname is not null and ii.content_type like 'image/%' and ii.created_at > now() - make_interval(days => ${days})
        union all
        select m.pathname, 'visit' as src, v.job, null as element_id, m.content_type, m.created_at from media m join visits v on v.id = m.visit_id where m.content_type like 'image/%' and m.created_at > now() - make_interval(days => ${days})
      ) p where not exists (select 1 from label_reads l where l.pathname = p.pathname) order by created_at desc limit ${room}`;
  } catch (e) { return { ok: false, error: 'query' }; }
  let read = 0, found = 0, bad = 0, none = 0, stop = '';
  for (const p of rows) {
    let res = 'error', tracking = null, note = '';
    try {
      const b = await get(p.pathname, { access: 'private' });
      const type = String(p.content_type || (b && b.blob && b.blob.contentType) || '').toLowerCase();
      if (!b || b.statusCode !== 200) { res = 'skip'; note = 'not readable'; }
      else if (!TYPES.includes(type)) { res = 'skip'; note = 'type ' + type; }
      else {
        const buf = Buffer.from(await new Response(b.stream).arrayBuffer());
        if (buf.length > 4.5 * 1024 * 1024) { res = 'skip'; note = 'too big'; }
        else {
          const a = await askClaude(buf, type);
          if (!a.ok) { stop = a.reason; break; }
          read++;
          if (!a.label || !a.numbers.length) { res = 'none'; none++; }
          else {
            res = 'label';
            const ref = p.element_id ? 'element ' + p.element_id : '';
            for (const n of a.numbers) {
              const raw = String(n && n.number || '').replace(/[\s-]/g, '').toUpperCase().slice(0, 40);
              if (!raw) continue;
              const ok = detect(raw)[0];
              if (ok) {
                found++; tracking = ok.number;
                const [dd] = p.job ? await sql`select id from parcels where tracking = ${ok.number} and job is null and box = 'dead' limit 1` : [];
                if (dd) { await sql`update parcels set job = ${p.job}, element_id = ${p.element_id || null}, box = 'transit', updated_at = now() where id = ${dd.id}`; await assignLabel(sql, dd.id); await logEvent(sql, dd.id, 'Eyes of Sina', 'attached', 'photo · project ' + p.job); }
                else { const ap = await addParcel({ number: ok.number, carrier: ok.carrier, job: p.job || '', element_id: p.element_id || null, source: 'photo', who: 'Eyes of Sina', ref: (ref || '') + ' · ' + p.pathname }); if (ap && ap.id) await sql`update parcels set src_path = ${p.pathname} where id = ${ap.id} and src_path is null`; }
              } else {
                bad++; tracking = raw; res = 'bad';
                await addParcel({ number: raw, carrier: n && n.carrier ? String(n.carrier).slice(0, 20) : '', job: '', source: 'photo (check digit failed, please look)', who: 'Eyes of Sina', ref: p.pathname });
              }
            }
          }
        }
      }
    } catch (e) { res = 'error'; note = String(e && e.message || e).slice(0, 120); }
    await sql`insert into label_reads(pathname, src, job, element_id, result, tracking, note) values(${p.pathname}, ${p.src}, ${p.job || null}, ${p.element_id || null}, ${res}, ${tracking}, ${note}) on conflict (pathname) do nothing`;
  }
  return { ok: true, read, found, bad, none, stopped: stop || null, left: Math.max(0, cfg.cap - u.c - read) };
}
export async function labelStats() {
  const sql = await db();
  await tables(sql);
  const [t] = await sql`select count(*) filter (where checked_at > date_trunc('day', now()) and result in ('label','none','bad'))::int as read, count(*) filter (where checked_at > date_trunc('day', now()) and result = 'none')::int as none, count(*) filter (where result in ('label','bad'))::int as labels from label_reads`;
  return t;
}
