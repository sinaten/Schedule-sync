import { parcelsDb, detect, addParcel, logEvent } from './parcels';
import { labelsFor, numberFormat, assignLabel } from './numbers';
import { checkSources } from './sourcecheck';
// Postman: looks for tracking numbers in the text people wrote on the site (pure code, no tokens). Every number goes to the Box with where it was found.
// A number found on a card of a project goes to In transit for that project; a number found with no project goes to Dead letter.
const errs = [];
async function rows(sql, f) { try { return await f(); } catch (e) { errs.push(String(e && e.message || e).slice(0, 120)); return []; } }
export async function scanSite(days = 14) {
  errs.length = 0;
  const sql = await parcelsDb();
  const d = Math.max(1, Math.min(90, days | 0));
  const found = [];
  const push = (list, make) => { for (const r of list) { const m = make(r); if (m && m.text) found.push(m); } };
  push(await rows(sql, () => sql`select job, element_id, description as text from issues where updated_at > now() - make_interval(days => ${d})`), (r) => ({ ...r, source: 'issue card', ref: 'card ' + r.element_id, who: 'scan' }));
  push(await rows(sql, () => sql`select job, element_id, no, body as text from action_plans where updated_at > now() - make_interval(days => ${d})`), (r) => ({ ...r, source: 'action plan', ref: 'card ' + r.element_id + ' · plan #' + r.no, who: 'scan' }));
  push(await rows(sql, () => sql`select job, element_id, scope, author, body as text from issue_items where kind in ('comment', 'chat') and body is not null and created_at > now() - make_interval(days => ${d})`), (r) => ({ ...r, source: r.scope === 'issue' ? 'issue card comment' : 'action plan comment', ref: 'card ' + r.element_id, who: r.author || 'scan' }));
  push(await rows(sql, () => sql`select job, issue_el as element_id, issue_card, username, content as text from ai_chats where role = 'user' and created_at > now() - make_interval(days => ${d})`), (r) => ({ ...r, source: 'chat', ref: r.element_id ? 'card ' + r.element_id : null, who: r.username || 'scan' }));
  push(await rows(sql, () => sql`select job, bar, author, body as text from followup_items where created_at > now() - make_interval(days => ${d})`), (r) => ({ ...r, element_id: null, source: 'follow-up ' + r.bar, ref: null, who: r.author || 'scan' }));
  push(await rows(sql, () => sql`select job, element_id, dir, from_addr, coalesce(subject, '') || chr(10) || coalesce(body, '') || chr(10) || coalesce(summary, '') as text from issue_mails where created_at > now() - make_interval(days => ${d})`), (r) => ({ job: r.job, element_id: r.element_id, text: r.text, source: r.dir === 'in' ? 'email received' : 'email sent', ref: 'card ' + r.element_id, who: 'scan' }));
  let seen = 0, added = 0, moved = 0;
  const nf = await numberFormat(sql).catch(() => null);
  const lc = {};
  const refOf = async (f) => { if (!f.element_id || !f.job) return f.ref || ''; const k = f.job + '|' + f.element_id; lc[k] ||= await labelsFor(sql, f.job, f.element_id, nf).catch(() => ({ issue: '', plan: '' })); const l = lc[k]; return l.issue ? l.issue + (/plan|action/i.test(f.source) ? ' \u203a ' + l.plan : '') : (f.ref || ''); };
  for (const f of found) {
    for (const t of detect(f.text)) {
      seen++;
      try {
        const job = String(f.job || '');
        f.ref = await refOf(f);
        if (job) {
          // known already with no project: this card tells which project it belongs to
          const [dd] = await sql`select id from parcels where tracking = ${t.number} and job is null and box = 'dead' limit 1`;
          if (dd) { await sql`update parcels set job = ${job}, element_id = ${f.element_id || null}, ref = ${f.ref || null}, box = 'transit', updated_at = now() where id = ${dd.id}`; await assignLabel(sql, dd.id); await logEvent(sql, dd.id, f.who, 'attached', f.source + (f.ref ? ' · ' + f.ref : '') + ' · project ' + job); moved++; continue; }
        }
        const res = await addParcel({ number: t.number, carrier: t.carrier, job, element_id: f.element_id || null, source: f.source, who: f.who, ref: f.ref || '' });
        if (res.created) added++;

      } catch (e) { /* one bad row never stops the scan */ }
    }
  }
  try { const nl = await sql`select id from parcels where job is not null and element_id is not null and label is null order by id limit 200`; for (const x of nl) await assignLabel(sql, x.id); } catch (e) { /* labels are optional */ }
  let sc = { gone: 0, back: 0 };
  try { sc = await checkSources(sql); } catch (e) { /* optional */ }
  return { ok: true, texts: found.length, mails: found.filter((f) => /^email/.test(f.source)).length, errors: errs.slice(0, 3), numbers: seen, added, moved, ...sc };
}
