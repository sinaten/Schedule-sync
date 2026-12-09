// Maintenance items (training models, for Sina to walk through). Stored in settings as maint:<id>.
// A model of an item is a normal job named Library-<Slug>-<n>, published from Revit like any other model.
const s = (v, n) => String(v == null ? '' : v).slice(0, n);
export const slugOf = (name) => 'Library-' + (String(name || '').replace(/[^A-Za-z0-9؀-ۿ]+/g, ' ').trim().split(' ').filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('') || 'Item');
export function cleanMaint(v) {
  v = v && typeof v === 'object' ? v : {};
  const models = Math.max(0, Math.min(40, parseInt(v.models, 10) || 0));
  const steps = (Array.isArray(v.steps) ? v.steps : []).slice(0, 60).map((x) => ({
    text: s(x && x.text, 2000),
    model: Math.max(0, Math.min(40, parseInt(x && x.model, 10) || 0)),
    view: s(x && x.view, 60),
    media: /^[PV]\d{1,3}$/.test(String(x && x.media)) ? String(x.media) : '',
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
    media: (Array.isArray(v.media) ? v.media : []).slice(0, 200).map((m) => ({ id: String(m && m.id), k: m && m.k === 'video' ? 'video' : 'photo', name: s(m && m.name, 80), path: s(m && m.path, 300) })).filter((m) => /^[PV]\d{1,3}$/.test(m.id) && m.path.startsWith('maint/') && !m.path.includes('..')),
    steps,
  };
}
