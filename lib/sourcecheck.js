import { cardAlert } from './cardalerts';
import { logEvent } from './parcels';
// Postman keeps watching where a number came from. If the text, comment, chat or photo that held it was deleted or changed so the number is gone,
// the parcel gets "source removed": it stays (nothing is deleted) and the card shows a minus button so a person confirms. If the number comes back the mark goes away.
const SRC = ['issue card', 'action plan', 'issue card comment', 'action plan comment', 'chat', 'photo'];
const norm = (t) => String(t || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
async function q(f) { try { return await f(); } catch (e) { return []; } }
export async function checkSources(sql) {
  const ps = await q(() => sql`select id, tracking, job, element_id, source, src_path, gone_at from parcels where order_id is null and box in ('transit', 'dead') and job is not null and element_id is not null and created_at > now() - interval '60 days' limit 200`);
  let gone = 0, back = 0;
  for (const p of ps) {
    if (!SRC.some((s) => String(p.source || '').startsWith(s))) continue;
    const t = norm(p.tracking);
    let here = false;
    if (String(p.source).startsWith('photo') && p.src_path) {
      const a = await q(() => sql`select 1 as x from issue_items where pathname = ${p.src_path} limit 1`);
      const b = a.length ? a : await q(() => sql`select 1 as x from media where pathname = ${p.src_path} limit 1`);
      here = b.length > 0;
    } else {
      const texts = [];
      for (const r of await q(() => sql`select description as t from issues where job = ${p.job} and element_id = ${p.element_id}`)) texts.push(r.t);
      for (const r of await q(() => sql`select body as t from action_plans where job = ${p.job} and element_id = ${p.element_id}`)) texts.push(r.t);
      for (const r of await q(() => sql`select body as t from issue_items where job = ${p.job} and element_id = ${p.element_id} and body is not null`)) texts.push(r.t);
      for (const r of await q(() => sql`select content as t from ai_chats where job = ${p.job} and issue_el = ${p.element_id}`)) texts.push(r.t);
      here = texts.some((x) => norm(x).includes(t));
    }
    if (!here && !p.gone_at) {
      await sql`update parcels set gone_at = now(), gone_note = 'The place this number came from was removed or changed', updated_at = now() where id = ${p.id}`;
      await logEvent(sql, p.id, 'Postman', 'source removed', 'the text or photo with ' + p.tracking + ' is gone');
      await cardAlert(sql, p.job, p.element_id, 'source', 'Number ' + p.tracking + ' is no longer in the card. Check the parcel and remove it if it was a mistake.');
      gone++;
    } else if (here && p.gone_at) {
      await sql`update parcels set gone_at = null, gone_note = null where id = ${p.id}`;
      await logEvent(sql, p.id, 'Postman', 'source back', '');
      back++;
    }
  }
  return { gone, back };
}
