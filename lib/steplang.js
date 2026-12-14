// Language blocks inside one step text: "FA: ... EN: ... ES: ..." (capital letters and a colon). Text before the first marker is for every language.
// Sina reads only the block of the language she speaks; a step without markers is read as it is.
const RE = /(^|\s)(FA|EN|ES)\s*[:：]\s*/g;
export function langParts(t) {
  const s = String(t == null ? '' : t), out = { common: '', fa: '', en: '', es: '' };
  let last = 0, cur = 'common', m; RE.lastIndex = 0;
  while ((m = RE.exec(s))) { out[cur] += s.slice(last, m.index); cur = m[2].toLowerCase(); last = RE.lastIndex; }
  out[cur] += s.slice(last);
  Object.keys(out).forEach((k) => { out[k] = out[k].replace(/\s{2,}/g, ' ').trim(); });
  return out;
}
export const hasLang = (p) => !!(p.fa || p.en || p.es);
// the text to say in `lang` ('fa' | 'en' | 'es'); if that language is missing, the first one written (the AI translates it)
export function pickLang(p, lang) {
  if (!hasLang(p)) return { text: p.common, exact: true };
  const k = p[lang] ? lang : ['en', 'fa', 'es'].find((x) => p[x]);
  return { text: [p.common, p[k]].filter(Boolean).join(' '), exact: k === lang, lang: k };
}
