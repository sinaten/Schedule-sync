// Element numbers in a step text. "(EL 123456)" marks a Revit element: the player shows it as a blue link,
// and Sina zooms on it at the moment she says that part. The Save button of a model turns bare numbers into (EL n).
const KEEP = /\(AI[.:][\s\S]*?\)|\[\[[^\]]*\]\]|\(EL\s*\d+\)/gi;   // never touched: private AI notes, [[tags]], tags already made
export function tagEls(text) {
  const s = String(text == null ? '' : text);
  let out = '', last = 0, m;
  const bare = (x) => x.replace(/(?<![A-Za-z0-9.])_*E?(\d{5,9})_*(?![A-Za-z0-9.])/g, '(EL $1)');
  KEEP.lastIndex = 0;
  while ((m = KEEP.exec(s))) { out += bare(s.slice(last, m.index)) + m[0]; last = m.index + m[0].length; }
  return out + bare(s.slice(last));
}
export function elNums(text) { const r = []; String(text || '').replace(/\(EL\s*(\d{1,9})\)/gi, (_, n) => { if (!r.includes(n)) r.push(n); return ''; }); return r; }
export function sayEls(text) { return String(text || '').replace(/\(AN\s*\d+\)\s*/gi, '').replace(/\(EL\s*(\d{1,9})\)/gi, '[zoom:$1]'); }   // for Sina: only a marker where she must call maint_zoom; the number itself is never spoken
// the saved angle written right before an element: "(AN 3) (EL 1262292)" -> '3' (the angle is a separate mark; the element number never carries camera data)
export function anOf(text, el) { const m = new RegExp('\\(AN\\s*(\\d+)\\)\\s*\\(EL\\s*' + String(el).replace(/\D/g, '') + '\\)', 'i').exec(String(text || '')); return m ? m[1] : ''; }
