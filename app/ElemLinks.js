'use client';
import { useEffect, useState } from 'react';
import { SECOND, miniInline } from './layoutSwap';

// Numbers in a text that are exactly the Revit number of a part of the open model become blue links: a click sends the camera to that part.
// A number that is not a part of the model (a phone number, a time) stays plain text.
export function useModelIds() {
  const [, setT] = useState(0);
  useEffect(() => {
    const f = () => setT((x) => x + 1);
    window.addEventListener('ss-byid', f);
    return () => window.removeEventListener('ss-byid', f);
  }, []);
}
export function isPart(n) {
  const by = typeof window !== 'undefined' ? window.__ssById : null;
  return !!(by && by[parseInt(n, 10)]);
}
export function goPart(n, from) {
  // while a Maintenance lesson is open, an element link opens the small element window of the player
  try { if (typeof window !== 'undefined' && window.__ssMaintId) { window.dispatchEvent(new CustomEvent('ss-maint-zoom', { detail: { element: String(n) } })); return; } } catch (e) { /* fall through */ }
  try {
    const card = SECOND && from && from.closest && from.closest('[data-mini-card]');
    if (card && miniInline()) { window.dispatchEvent(new CustomEvent('ss-second-open', { detail: { element: String(n) } }));
      // the main model still zooms to the element and draws its dotted frame, as before; the page does not jump up because the second viewer is beside the cards
      const r0 = window.__ssGoElement ? window.__ssGoElement(n) : null;
      if (r0 && !r0.ok) window.dispatchEvent(new CustomEvent('ss-elem-msg', { detail: r0.msg }));
      return;
    }
  } catch (e) { /* fall through to the main model */ }
  try { const b = document.querySelector('.v3-box'); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ }
  const r = window.__ssGoElement ? window.__ssGoElement(n) : null;
  if (r && !r.ok) window.dispatchEvent(new CustomEvent('ss-elem-msg', { detail: r.msg }));
}
export function linkNums(t, key, noE) {
  const s = String(t == null ? '' : t);
  const out = []; let last = 0, m, k = 0;
  const re = /(?<![\w.])E?\d{5,9}(?![\w.])/g;
  while ((m = re.exec(s))) {
    const n = m[0].replace(/^E/, '');
    if (!isPart(n)) continue;
    if (m.index > last) out.push(<span key={key + 's' + k++}>{s.slice(last, m.index)}</span>);
    out.push(<button key={key + 'n' + k++} type="button" title={'Show element ' + n + ' in the model'} onClick={(e) => { e.stopPropagation(); goPart(n, e.currentTarget); }} style={{ display: 'inline', border: 0, background: 'none', padding: 0, margin: 0, font: 'inherit', color: '#1a6fd4', textDecoration: 'underline', cursor: 'pointer' }}>{noE ? n : 'E' + n}</button>);
    last = m.index + m[0].length;
  }
  if (!out.length) return s;
  if (last < s.length) out.push(<span key={key + 's' + k++}>{s.slice(last)}</span>);
  return out;
}

// Any text (chat, notes): "EL 1262292" / "(EL 1262292)" is always a blue link to that element; a plain number is a link only when it is a part of the open model.
export function elLinks(t, key) {
  const s = String(t == null ? '' : t);
  const out = []; let last = 0, m, k = 0;
  const re = /\(?\bEL\s*(\d{5,9})\)?|(?<![\w.])E?(\d{5,9})(?![\w.])/g;
  while ((m = re.exec(s))) {
    const tagged = !!m[1], n = m[1] || m[2];
    if (!tagged && !isPart(n)) continue;
    if (m.index > last) out.push(<span key={key + 's' + k++}>{s.slice(last, m.index)}</span>);
    out.push(<button key={key + 'n' + k++} type="button" title={'Show element ' + n + ' in the model'} onClick={(e) => { e.stopPropagation(); goPart(n, e.currentTarget); }} style={{ display: 'inline', border: 0, background: 'none', padding: 0, margin: 0, font: 'inherit', color: '#1a6fd4', textDecoration: 'underline', cursor: 'pointer' }}>{tagged ? 'EL ' + n : n}</button>);
    last = m.index + m[0].length;
  }
  if (!out.length) return s;
  if (last < s.length) out.push(<span key={key + 's' + k++}>{s.slice(last)}</span>);
  return out;
}
