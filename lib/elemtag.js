// Element numbers in a step text. "(EL 123456)" marks a Revit element: the player shows it as a blue link,
// and Sina zooms on it at the moment she says that part. The Save button of a model turns bare numbers into (EL n).
const KEEP = /\(AI[.:][\s\S]*?\)|\[\[[^\]]*\]\]|\(EL\s*\d+\)/gi;   // never touched: private AI notes, [[tags]], tags already made
export function tagEls(text) {
  const s = fixEl(text == null ? '' : text);
  let out = '', last = 0, m;
  const bare = (x) => x.replace(/(?<![A-Za-z0-9.])_*E?(\d{5,9})_*(?![A-Za-z0-9.])/g, '(EL $1)');
  KEEP.lastIndex = 0;
  while ((m = KEEP.exec(s))) { out += bare(s.slice(last, m.index)) + m[0]; last = m.index + m[0].length; }
  return out + bare(s.slice(last));
}
export function elNums(text) { const r = []; fixEl(text).replace(/\(EL\s*(\d{1,9})\)/gi, (_, n) => { if (!r.includes(n)) r.push(n); return ''; }); return r; }
export function sayEls(text) { return normPairs(text).replace(/\(AN\s*\d+\)\s*/gi, '').replace(/\(EL\s*(\d{1,9})\)/gi, '[zoom:$1]'); }   // for Sina: only a marker where she must call maint_zoom; the number itself is never spoken
// the saved angle written right before an element: "(AN 3) (EL 1262292)" -> '3' (the angle is a separate mark; the element number never carries camera data)
export function anOf(text, el) { const m = new RegExp('\\(AN\\s*(\\d+)\\)\\s*\\(EL\\s*' + String(el).replace(/\D/g, '') + '\\)', 'i').exec(normPairs(text)); return m ? m[1] : ''; }

// A view and an element belong together as one pair, in either order and with or without an outer bracket:
//   (AN 3)(EL 1262292)   (EL 1262292)(AN 3)   ((AN 3)(EL 1262292))   ((EL 1262292)(AN 3))   -> always "(AN 3)(EL 1262292)"
// An element alone (no view) stays as it is.
// a typo like "(1253039EL)" or "(1253039 EL)" is read as "(EL1253039)"
export function fixEl(text) { return String(text || '').replace(/\(\s*(\d{5,9})\s*EL\s*\)/gi, '(EL$1)'); }
export function normPairs(text) {
  return fixEl(text)
    .replace(/\(\s*(\(\s*AN\s*\d+\s*\))\s*[,\s]*(\(\s*EL\s*\d+\s*\))\s*\)/gi, '$1$2')
    .replace(/\(\s*(\(\s*EL\s*\d+\s*\))\s*[,\s]*(\(\s*AN\s*\d+\s*\))\s*\)/gi, '$2$1')
    .replace(/(\(\s*EL\s*\d+\s*\))[,\s]*(\(\s*AN\s*\d+\s*\))(?!\s*\(\s*EL)/gi, '$2$1');
}

// FAST QUESTION table: every element written in the lesson with the saved views it is paired with.
// steps = [{ texts: [every language text of the step], model }]; returns [{ el, name, views:[...in order], last, steps:[...], model }]
export function viewTable(steps) {
  const rows = new Map();
  (steps || []).forEach((st, k) => {
    (st.texts || []).filter(Boolean).forEach((tx, ti) => {
      const s = normPairs(tx), re = /(?:\(\s*AN\s*(\d+)\s*\))?\s*\(\s*EL\s*(\d{1,9})\s*\)/gi; let m;
      while ((m = re.exec(s))) {
        const el = m[2]; let r = rows.get(el);
        if (!r) { r = { el, name: '', views: [], last: '', steps: [], model: st.model || 0 }; rows.set(el, r); }
        if (!r.name && ti === 0) r.name = s.slice(Math.max(0, m.index - 40), m.index).replace(/\(AI[.:][\s\S]*$/i, '').replace(/[\(\)\[\]]|AN\s*\d+|EL\s*\d+/gi, ' ').replace(/^[\s\S]*[.:;!?؟۔]/, '').trim().split(/\s+/).slice(-3).join(' ');
        if (m[1]) { if (!r.views.includes(m[1])) r.views.push(m[1]); r.last = m[1]; }
        if (!r.steps.includes(k + 1)) r.steps.push(k + 1);
      }
    });
  });
  return [...rows.values()];
}
// the view to open for an element: the LAST one written for it (top to bottom through the lesson), '' if none
export function lastViewOf(steps, el) { const r = viewTable(steps).find((x) => x.el === String(el).replace(/\D/g, '')); return r ? r.last : ''; }
