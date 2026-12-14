import { getCamViews } from './camviews';
import { stripAi, aiNotes } from './aitext';
import { langParts, hasLang, pickLang } from './steplang';
// Maintenance items for Sina and the player: finding one from the person's words, and turning its steps (with [[tags]]) into things to show.
export const addrOf = (item, n) => item.slug + '-' + n;
const norm = (t) => String(t || '').toLowerCase().replace(/[\s_\-.,;:!?()\[\]]+/g, ' ').trim();
export async function allItems(sql) {
  const rows = await sql`select key, value from settings where starts_with(key, 'maint:')`;
  return rows.map((r) => ({ id: r.key.slice(6), ...r.value }));
}
export function matchScore(item, q) {
  const Q = norm(q); if (!Q) return 0;
  const ok = Object.values(item.msyn || {}).flatMap((g) => Object.values(g || {}).flatMap((l) => (l || []).filter((w) => w.ok).map((w) => w.v)));
  const names = [item.name, ...String(item.syn || '').split(/[,\n،]/), ...ok].map(norm).filter((x) => x.length >= 2);
  let best = 0;
  for (const nm of names) { if (Q.includes(nm)) best = Math.max(best, 2 + nm.length / 100); else if (Q.length >= 3 && nm.includes(Q)) best = Math.max(best, 1); }
  return best;
}
export const isAssigned = (item, job) => !!item.general || (!!job && (item.projects || []).includes(job));
const TAG = /\[\[\s*([^\]]+?)\s*\]\]/g;
export async function compile(sql, item) {
  const mediaBy = Object.fromEntries((item.media || []).map((m) => [m.id, m]));
  const viewCache = {};
  const viewsOf = async (job) => (viewCache[job] = viewCache[job] || (await getCamViews(sql, job).catch(() => [])));
  const mediaTarget = (m) => ({ kind: 'media', video: m.k === 'video', file: m.k === 'file', pdf: /\.pdf$/i.test(m.path || ''), url: '/api/maint/file?p=' + encodeURIComponent(m.path) + '&raw=1', label: m.id + ' ' + m.name });
  const steps = [];
  for (let i = 0; i < (item.steps || []).length; i++) {
    const s = item.steps[i], targets = [];
    const add = (t) => { if (t && !targets.some((x) => JSON.stringify(x) === JSON.stringify(t))) targets.push(t); };
    if (s.media && mediaBy[s.media]) add(mediaTarget(mediaBy[s.media]));
    else if (s.pic) add({ kind: 'still', url: '/api/snap/file?id=' + s.pic, label: 'Picture' });
    else if (s.view && s.model) add({ kind: 'angle', job: addrOf(item, s.model), view: s.view, label: 'Angle' });
    else if (s.model) add({ kind: 'model', job: addrOf(item, s.model), label: 'Model ' + s.model });
    for (const m of String(s.text || '').matchAll(TAG)) {
      const t = m[1].toUpperCase().replace(/\s+/g, '');
      let x;
      if ((x = /^M(\d+)$/.exec(t))) add({ kind: 'model', job: addrOf(item, +x[1]), label: 'Model ' + x[1] });
      else if ((x = /^M(\d+)\.A(\d+)$/.exec(t))) { const job = addrOf(item, +x[1]); const v = (await viewsOf(job)).find((q) => q.n === +x[2]); if (v) add({ kind: 'angle', job, view: v.id, label: 'Angle ' + x[2] }); else add({ kind: 'model', job, label: 'Model ' + x[1] }); }
      else if ((x = /^M(\d+)\.S(\d+)$/.exec(t))) add({ kind: 'still', url: '/api/snap/file?id=' + x[2], label: 'Picture' });
      else if ((x = /^[PVF]\d+$/.exec(t)) && mediaBy[t]) add(mediaTarget(mediaBy[t]));
    }
    for (let k = targets.length - 1; k >= 0; k--) if (targets[k].kind === 'model' && targets.some((x) => x.kind === 'angle' && x.job === targets[k].job)) targets.splice(k, 1); // the angle already opens that model
    const sayAll = stripAi(String(s.text || '')).replace(TAG, '').replace(/\s{2,}/g, ' ').trim(), parts = langParts(sayAll);
    steps.push({ n: i + 1, model: s.model || 0, say: hasLang(parts) ? pickLang(parts, 'en').text : sayAll, sayBy: hasLang(parts) ? parts : undefined, targets, notes: aiNotes(s.text || '') });
  }
  return { id: item.id, name: item.name, rules: item.rules || '', ai: item.ai || {}, fq: item.fq || [], steps };
}
