import { db } from './db';
// Site Inspector: the list of every setting and rule of the site (where it lives, what it does) and a read-only check.
// It only READS and REPORTS. It never changes, switches off or deletes anything and never stops any work.
// topic = the job a setting does. Two entries with the same topic are a possible duplicate. Add a line here whenever a new setting is built.
export const REG = [
  { key: 'location_rules', name: 'Photo frame distance (green / orange / red)', where: 'AI > Agents > Eyes of Sina > Location Guard', topic: 'photo-frame', words: 'photo frame colour distance metres green orange red gps location' },
  { key: 'labelreader', name: 'Label Reader limits', where: 'AI > Agents > Eyes of Sina > Label Reader', topic: 'label-reader', words: 'label reader photos parcel tracking limit per day old photos' },
  { key: 'media_rules', name: 'Photo and video limits', where: 'Settings > Media rules', topic: 'media-limits', words: 'photo video size limit view delete window' },
  { key: 'qr_config', name: 'QR camera', where: 'Settings > QR table', topic: 'qr', words: 'qr camera scan section location' },
  { key: 'fade:settings', name: 'Fade', where: 'Settings > Fade', topic: 'fade', words: 'fade old items' },
  { key: 'history_rules', name: 'History', where: 'Settings > History rules', topic: 'history', words: 'history log keep' },
  { key: 'access', name: 'Access rules', where: 'Settings > Access rules', topic: 'access-rules', words: 'access who can open project role' },
  { key: 'user_perms', name: 'User access', where: 'Settings > User access', topic: 'user-access', words: 'user permission access project' },
  { key: 'col_perms', name: 'Column permissions', where: 'Settings / Projects', topic: 'column-permissions', words: 'column permission edit view table' },
  { key: 'user_views', name: 'User views', where: 'Users', topic: 'user-views', words: 'user views saved' },
  { key: 'id:format', name: 'Tracking ID format', where: 'Data mapping > Tracking IDs', topic: 'id-format', words: 'id format separator codes country city site number' },
  { key: 'id:issue', name: 'Issue number format', where: 'Data mapping > Tracking IDs', topic: 'issue-number', words: 'issue number card MR-ISS action plan number format' },
  { key: 'id:catalog', name: 'ID catalog', where: 'Data mapping > Tracking IDs', topic: 'id-catalog', words: 'id catalog names pending' },
  { key: 'id:pending', name: 'Pending IDs', where: 'Data mapping > Tracking IDs', topic: 'id-catalog', words: 'id pending new names to confirm' },
  { key: 'aiagents', name: 'AI agents (all prompts)', where: 'AI > Agents', topic: 'ai-agents', words: 'agent prompt manager worker checker' },
  { key: 'aitemplates', name: 'AI templates', where: 'AI > Templates', topic: 'ai-templates', words: 'template ai text' },
  { key: 'ai:guide', name: 'AI guide', where: 'AI > Guide', topic: 'ai-guide', words: 'guide site help' },
  { key: 'guideagent', name: 'Guide agent', where: 'AI > Guide', topic: 'ai-guide', words: 'guide agent on off' },
  { key: 'trackagent', name: 'Tracking agent (Claude web lookup)', where: 'AI / Orders', topic: 'tracking-lookup', words: 'tracking agent claude web lookup orders' },
  { key: 'stepicons', name: 'Parcel step icons', where: 'AI > Agents > Postman > Step icons', topic: 'step-icons', words: 'step icon parcel carrier scan' },
  { key: 'mailpoll', name: 'Mail polling', where: 'Mail', topic: 'mail', words: 'mail poll email inbox' },
  { key: 'mailcc', name: 'Mail copy (cc)', where: 'Mail', topic: 'mail', words: 'mail cc copy email' },
];
// settings keys that are made per project or per user on purpose
const PREFIX = ['layer:', 'camviews:', 'colorrules:', 'fk_', 'ai:guide-notes', 'mailpoll_at', 'ai:chat', 'cam', 'inspector:'];
export function findIn(q) {
  const w = String(q || '').toLowerCase().split(/[^a-z0-9]+/).filter((x) => x.length > 2);
  if (!w.length) return [];
  return REG.map((e) => ({ e, s: w.filter((x) => (e.name + ' ' + e.words + ' ' + e.where).toLowerCase().includes(x)).length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6).map((x) => x.e);
}
// Duplicate Finder: code only, no tokens.
export async function inspect() {
  const sql = await db();
  const out = [];
  const by = {};
  for (const e of REG) (by[e.topic] ||= []).push(e);
  for (const [t, l] of Object.entries(by)) {
    const places = [...new Set(l.map((e) => e.where))];
    if (l.length > 1 && places.length > 1) out.push({ kind: 'same-job', text: 'Several places do the same job (' + t + '): ' + l.map((e) => e.name + ' (' + e.where + ')').join(' and ') + '. Keep one.' });
  }
  let keys = [];
  try { keys = (await sql`select key from settings`).map((r) => r.key); } catch (e) { /* none */ }
  const known = new Set(REG.map((e) => e.key));
  for (const k of keys) {
    if (known.has(k) || PREFIX.some((p) => k.startsWith(p))) continue;
    out.push({ kind: 'unknown', text: 'A saved setting "' + k + '" is not in the Site Inspector list. If it is new, add it to lib/siteregistry.js so duplicates can be seen.' });
  }
  return out;
}
export async function saveLast(sql, findings) {
  const v = JSON.stringify({ at: new Date().toISOString(), findings });
  await sql`insert into settings(key, value) values('inspector:last', ${v}::jsonb) on conflict (key) do update set value = excluded.value`;
}
