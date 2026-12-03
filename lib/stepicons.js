// Icons of parcel steps (Admin > AI > Agents > Postman). A step gets the icon of the first rule whose words are in the carrier's text.
export const LIB = {
  truck: { l: 'Truck', d: 'M3 7h11v9H3z M14 10h4l3 3v3h-7z' },
  box: { l: 'Box', d: 'M3 8l9-5 9 5v9l-9 5-9-5z M3 8l9 5 9-5 M12 13v9' },
  building: { l: 'Building', d: 'M3 21h18M5 21V9l7-5 7 5v12M10 21v-6h4v6' },
  plane: { l: 'Plane', d: 'M10 14L3 11l18-8-8 18-3-7z M10 14l11-11' },
  ship: { l: 'Ship', d: 'M3 17l2 3h14l2-3z M5 17V11h14v6 M9 11V7h6v4' },
  hand: { l: 'Hand', d: 'M7 12V6a1.5 1.5 0 0 1 3 0v5 M10 11V4.5a1.5 1.5 0 0 1 3 0V11 M13 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 6-5 6-3 0-5-2-6-5l-1-3a1.5 1.5 0 0 1 3-1z' },
  back: { l: 'Return arrow', d: 'M9 7L4 12l5 5 M4 12h11a5 5 0 0 1 0 10h-2' },
  lock: { l: 'Lock', d: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3' },
  customs: { l: 'Customs', d: 'M12 3v18M5 8l7-5 7 5M5 13h14' },
  done: { l: 'Check', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M8 12.5l3 3 5-6' },
  warn: { l: 'Warning', d: 'M12 4l9 16H3z M12 10v4 M12 17v.01' },
  clock: { l: 'Clock', d: 'M12 7v5l3 2 M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z' },
  dot: { l: 'Dot', d: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z' },
};
export const DEFAULT_RULES = [
  { id: 'out', name: 'Out for delivery', words: 'out for delivery, on vehicle, with courier', icon: 'box' },
  { id: 'done', name: 'Delivered', words: 'delivered, left at, picked up by', icon: 'done' },
  { id: 'cus', name: 'Customs', words: 'customs, clearance, import', icon: 'customs' },
  { id: 'prob', name: 'Problem', words: 'exception, delay, failed, attempt', icon: 'warn' },
  { id: 'fac', name: 'At a facility', words: 'facility, arrived, local, hub', icon: 'building' },
  { id: 'tr', name: 'In transit', words: 'departed, in transit, on the way, shipped', icon: 'truck' },
];
const s = (v, n) => String(v == null ? '' : v).slice(0, n);
export function cleanRules(x) {
  const src = Array.isArray(x) ? x : DEFAULT_RULES;
  return src.slice(0, 40).map((r, i) => {
    const o = { id: s(r && r.id, 20) || 'r' + i, name: s(r && r.name, 60) || 'Step', words: s(r && r.words, 200), icon: LIB[r && r.icon] ? r.icon : 'dot' };
    const u = s(r && r.url, 300);
    if (/^https:\/\/[^\s"'<>]+$/i.test(u)) o.url = u;
    return o;
  });
}
// The rule for a step text, or null.
export function ruleFor(rules, text) {
  const t = String(text || '').toLowerCase();
  if (!t) return null;
  for (const r of rules || []) {
    const w = String(r.words || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (w.some((x) => t.includes(x))) return r;
  }
  return null;
}
