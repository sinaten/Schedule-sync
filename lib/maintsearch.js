// Sina's FAST QUESTION search: the person asks about a part (any language, digits or number words) -> where is it?
import { sayEls, lastViewOf, fixEl } from './elemtag';

const NUMW = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  'یک': 1, 'یه': 1, 'دو': 2, 'سه': 3, 'چهار': 4, 'پنج': 5, 'شش': 6, 'شیش': 6, 'هفت': 7, 'هشت': 8, 'ده': 10, 'نُه': 9,
  'اول': 1, 'دوم': 2, 'سوم': 3, 'چهارم': 4, 'پنجم': 5, 'ششم': 6, 'هفتم': 7,
  uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9, dix: 10,
  eins: 1, zwei: 2, drei: 3, vier: 4, 'fünf': 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10,
  bir: 1, iki: 2, 'üç': 3, 'dört': 4, 'beş': 5, 'altı': 6, yedi: 7, sekiz: 8, dokuz: 9,
  'один': 1, 'два': 2, 'три': 3, 'четыре': 4, 'пять': 5, 'шесть': 6, 'семь': 7,
  '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
};
const STOP = /^(the|where|what|is|are|show|me|how|can|you|and|of|to|a|in|on|here|number|no|num|numero|nummer|که|کجاست|کجا|را|رو|و|از|به|این|آن|شماره|اینجاست|اینجا|نشان|بده|el|dónde|donde|está|esta|muestra|aquí|aqui|el|la|un|una)$/;

export function fold(t) {
  return String(t == null ? '' : t).toLowerCase()
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06F0)).replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[ً-ٟ‌]/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک')
    .split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => (NUMW[w] != null ? String(NUMW[w]) : w)).join(' ');
}
export const queryTokens = (q) => fold(q).split(' ').filter((w) => w && !STOP.test(w) && (w.length >= 2 || /^\d$/.test(w)));
const hasNum = (f, n) => new RegExp('(?<!\\d)' + n + '(?!\\d)').test(f);

export function searchItem(item, query) {
  const toks = queryTokens(query); if (!toks.length) return [];
  const qDig = toks.filter((w) => /^\d+$/.test(w)), qWords = toks.filter((w) => !/^\d+$/.test(w));
  const steps = item.steps || [];
  const fqHit = [];   // the Fast question table first: part name or any synonym (any language)
  (item.fq || []).forEach((r) => {
    const terms = [r.name].concat(String(r.syn || '').split(/[,،;\n]/));
    const ok = terms.some((tm) => {
      const tt = queryTokens(tm); if (!tt.length) return false;
      const tDig = tt.filter((w) => /^\d+$/.test(w)), tWords = tt.filter((w) => !/^\d+$/.test(w));
      if (qDig.length || tDig.length) { if (qDig.length !== tDig.length || !qDig.every((d) => tDig.includes(d))) return false; }
      if (!qWords.length) return tt.length > 0;
      return qWords.every((w) => tWords.some((x) => x.includes(w) || w.includes(x)));
    });
    if (!ok) return;
    const re = new RegExp('EL\\s*' + r.el + '(?!\\d)', 'i');
    const si = steps.findIndex((x) => [x.say, ...Object.values(x.sayBy || {})].some((tx) => re.test(fixEl(String(tx || '')))));
    fqHit.push({ step: si >= 0 ? si + 1 : undefined, model: (si >= 0 && steps[si].model) || r.m || undefined, score: 1, text: r.name, elements: [r.el], from_fast_question_table: true, saved_view_opens_automatically: (r.on || []).length > 0 });
  });
  const vsteps = steps.map((x) => ({ texts: [x.say, ...Object.values(x.sayBy || {})] }));
  const found = [];
  steps.forEach((st, k) => {
    const texts = Object.values(st.sayBy || {}).concat([st.say]).filter(Boolean);
    let best = null;
    texts.forEach((tx) => {
      const raw = fixEl(String(tx)), parts = raw.split(/(?<=[.!?؟۔])\s+/);
      parts.forEach((pt) => {
        const f = fold(pt.replace(/\(+\s*(?:AN|EL)\s*\d+\s*\)+/gi, ' ')), hit = toks.filter((w) => (/^\d+$/.test(w) ? hasNum(f, w) : f.includes(w))).length, sc = hit / toks.length;
        const at = raw.indexOf(pt), near = raw.slice(Math.max(0, at), at + pt.length + 160), hasEl = /EL\s*\d{5,9}/i.test(near) ? 0.01 : 0;
        if (hit && sc >= 0.6 && (!best || sc + hasEl > best.sc)) best = { sc: sc + hasEl, pt, near };
      });
    });
    if (best) { const els = [...new Set((best.near.match(/EL\s*(\d{5,9})/gi) || []).map((m) => m.replace(/\D/g, '')))]; found.push({ step: k + 1, model: st.model || undefined, has_saved_view: els.some((e) => !!lastViewOf(vsteps, e)) || undefined, score: +Math.min(1, best.sc).toFixed(2), text: sayEls(best.pt).replace(/\[zoom:\d+\]/g, '').trim().slice(0, 240), elements: els.slice(0, 3) }); }
  });
  found.sort((a, b) => b.score - a.score || a.step - b.step);
  return fqHit.concat(found.filter((f) => !fqHit.some((h) => h.step === f.step))).slice(0, 4);
}
