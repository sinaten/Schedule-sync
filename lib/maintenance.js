// Maintenance items (training models, for Sina to walk through). Stored in settings as maint:<id>.
// A model of an item is a normal job named Library-<Slug>-<n>, published from Revit like any other model.
const s = (v, n) => String(v == null ? '' : v).slice(0, n);
export const slugOf = (name) => 'Library-' + (String(name || '').replace(/[^A-Za-z0-9؀-ۿ]+/g, ' ').trim().split(' ').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('') || 'Item');
export function cleanMaint(v) {
  v = v && typeof v === 'object' ? v : {};
  const models = Math.max(0, Math.min(40, parseInt(v.models, 10) || 0));
  const steps = (Array.isArray(v.steps) ? v.steps : []).slice(0, 60).map((x) => ({
    text: s(x && x.text, 8000),
    model: Math.max(0, Math.min(40, parseInt(x && x.model, 10) || 0)),
    view: s(x && x.view, 60),
    media: /^[PVF]\d{1,3}$/.test(String(x && x.media)) ? String(x.media) : '',
    src: /^(fa|en|es|zh|ar|fr|de|tr|hi|pt|ru)$/.test(String(x && x.src)) ? String(x.src) : '',   // the language the person writes; the others follow it
    man: (Array.isArray(x && x.man) ? x.man : []).map((q) => String(q)).filter((q) => /^(fa|en|es|zh|ar|fr|de|tr|hi|pt|ru)$/.test(q)).slice(0, 11),   // languages edited by hand: never overwritten by the translation
    pic: s(x && x.pic, 20),   // a still picture (Snapshots id) instead of / besides a camera angle
  }));
  return {
    name: s(v.name, 80).trim() || 'New item',
    slug: /^Library-[A-Za-z0-9؀-ۿ]{1,60}$/.test(String(v.slug || '')) ? String(v.slug) : slugOf(v.name),
    general: !!v.general,
    projects: (Array.isArray(v.projects) ? v.projects : []).slice(0, 200).map((p) => s(p, 120)).filter(Boolean),
    rules: s(v.rules, 4000),
    syn: s(v.syn, 2000),
    models,
    // FAST QUESTION table: one row per part {m model, name, el element, views[] in order, on[] ticked views, gone: no longer in the text}
    fq: (Array.isArray(v.fq) ? v.fq : []).slice(0, 300).map((r) => ({ m: Math.max(0, Math.min(40, parseInt(r && r.m, 10) || 0)), name: s(r && r.name, 80), el: s(r && r.el, 9).replace(/\D/g, ''), views: (Array.isArray(r && r.views) ? r.views : []).map((x) => parseInt(x, 10)).filter((x) => x >= 1 && x <= 9999).slice(0, 40), syn: s(r && r.syn, 400), on: (Array.isArray(r && r.on) ? r.on : []).map((x) => parseInt(x, 10)).filter((x) => x >= 1 && x <= 9999).slice(0, 40), gone: !!(r && r.gone), manual: !!(r && r.manual) })).filter((r) => r.el),
    fqdel: (Array.isArray(v.fqdel) ? v.fqdel : []).map((x) => s(x, 9).replace(/\D/g, '')).filter(Boolean).slice(0, 300),   // parts the person deleted from the Fast question table: Update does not bring them back
    removed: (Array.isArray(v.removed) ? v.removed : []).map((x) => parseInt(x, 10)).filter((x) => x >= 1 && x <= 40).slice(0, 40),   // model cards deleted from the item (their Revit models and addresses stay)
    media: (Array.isArray(v.media) ? v.media : []).slice(0, 200).map((m) => ({ id: String(m && m.id), k: m && m.k === 'video' ? 'video' : m && m.k === 'file' ? 'file' : 'photo', model: Math.max(0, Math.min(40, parseInt(m && m.model, 10) || 0)), name: s(m && m.name, 80), path: s(m && m.path, 300) })).filter((m) => /^[PVF]\d{1,3}$/.test(m.id) && m.path.startsWith('maint/') && !m.path.includes('..')),
    // per model: how Sina explains it (start, style, own instruction) and its own synonyms per language (only ticked ones are used)
    ai: Object.fromEntries(Object.entries(v.ai && typeof v.ai === 'object' ? v.ai : {}).filter(([k]) => /^\d{1,2}$/.test(k)).slice(0, 40).map(([k, a]) => [k, { start: s(a && a.start, 12), style: a && a.style === 'detailed' ? 'detailed' : 'short', note: s(a && a.note, 1500), lang: ['en', 'fa', 'es'].includes(a && a.lang) ? a.lang : '', orbit: !(a && a.orbit === false), popup: ['rotate', 'fixed', 'zoom'].includes(a && a.popup) ? a.popup : 'rotate', speed: Math.max(1, Math.min(10, parseInt(a && a.speed, 10) || 3)) }])),
    msyn: Object.fromEntries(Object.entries(v.msyn && typeof v.msyn === 'object' ? v.msyn : {}).filter(([k]) => /^\d{1,2}$/.test(k)).slice(0, 40).map(([k, g]) => [k, Object.fromEntries(['en', 'fa', 'es'].map((l) => [l, (Array.isArray(g && g[l]) ? g[l] : []).slice(0, 30).map((w) => ({ v: s(w && w.v, 80).trim(), ok: !!(w && w.ok) })).filter((w) => w.v)]))])),
    steps,
  };
}
