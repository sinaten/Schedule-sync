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
export function sayEls(text) { return String(text || '').replace(/\(EL\s*(\d{1,9})\)/gi, '$1 [zoom:$1]'); }   // for Sina: the number, then a marker where she must call maint_zoom
