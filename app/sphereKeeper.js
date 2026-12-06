// PageKeeper: while Sina explains or fills a page of the AI sphere, every 5 seconds it checks that the page is really open.
// - nothing is open and the page was not seen open: one command to open it (never when it is open, and never while another window is open, so nothing flickers)
// - closed again by the person twice, or it never opens: it stops, tells Sina "the page is closed" (no explaining, no filling) and keeps a memory
// - when the page is open again: Sina goes on from the remembered point, not from the start
// Every decision is logged with the prefix [PageKeeper].
const slugOf = () => { try { const m = location.pathname.match(/^\/j\/([^/]+)/); return m ? m[1] : ''; } catch (e) { return ''; } };
const KEY = () => 'ss-pk:' + slugOf();
const LIFE = 24 * 3600 * 1000, ACTIVE = 10 * 60 * 1000;
// ON/OFF SWITCH. false = PageKeeper is on hold: nothing runs, nothing is stored, Sina never hears from it. Set true to bring it back (all the code stays).
export const PK_ENABLED = false;
const log = (...a) => { try { console.log('[PageKeeper]', ...a); } catch (e) { /* ignore */ } };
let hold = 0;
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY()) || 'null'); if (s && Date.now() - s.at < LIFE) return s; } catch (e) { /* ignore */ } return null; };
const save = (s) => { try { localStorage.setItem(KEY(), JSON.stringify(s)); } catch (e) { /* ignore */ } };
const START = /(ثبت|ایجاد|بنویس).{0,25}(ایشو|مشکل)|(ایشو|مشکل).{0,25}(ثبت|ایجاد)|(register|report|log|create|file|record) (an |a |the )?(issue|problem)|(registrar|reportar|crear).{0,20}(incidencia|problema)|(登记|报告|记录).{0,6}(问题)/i;
const STOP = /(از اول|بس ?(است|کن|ه)|بیخیال|کنسل|لغو)|\b(cancel|stop|start over|never ?mind|forget it)\b/i;
export const pkIsStart = (t) => START.test(String(t || ''));
export const pkIsStop = (t) => STOP.test(String(t || ''));
export function pkScenario(on) { if (!PK_ENABLED) return; const s = load() || {}; s.scn = !!on; s.at = Date.now(); s.touch = Date.now(); if (!on) { s.want = ''; s.closed = false; s.closes = 0; s.tries = 0; s.seen = false; } save(s); log('scenario', on ? 'on' : 'off'); }
export function pkOn() { if (!PK_ENABLED) return false; const s = load(); return !!(s && s.scn); }
export function pkWant(key) { if (!PK_ENABLED) return; const s = load() || {}; if (!s.scn) return; if (s.want !== key) { s.closes = 0; s.tries = 0; s.closed = false; s.seen = false; } s.want = key; s.at = Date.now(); s.touch = Date.now(); save(s); log('want', key); }
export function pkTouch() { if (!PK_ENABLED) return; const s = load(); if (s) { s.touch = Date.now(); save(s); } }
export function pkClear() { if (!PK_ENABLED) return; try { localStorage.removeItem(KEY()); } catch (e) { /* ignore */ } log('cleared'); }
export function pkClosed() { if (!PK_ENABLED) return false; const s = load(); return !!(s && s.closed); }
export function pkResume() { if (!PK_ENABLED) return false; const s = load(); if (!s || !s.closed) return false; s.closed = false; s.closes = 0; s.tries = 0; s.touch = Date.now(); save(s); hold = Date.now() + 2500; window.dispatchEvent(new CustomEvent('ss-sphere-open', { detail: { key: s.want, direct: true, replace: true } })); log('resume asked, opening', s.want); return true; }
export function pkMemory() { if (!PK_ENABLED) return ''; const s = load(); if (!s || !s.want) return ''; return 'window=' + s.want + (s.element ? '; element=' + s.element : '') + (s.priority ? '; priority=' + s.priority : '') + (s.text ? '; text so far="' + String(s.text).slice(0, 160) + '"' : ''); }
export function pkStatus() { if (!PK_ENABLED) return 'off'; const s = load(); if (!s || !s.want) return 'idle'; return s.closed ? 'PAGE CLOSED (' + s.want + '): do NOT explain and do NOT fill; say one kind sentence that the page is closed and wait' : 'watching ' + s.want; }
export function startKeeper(emit, getDraft) {
  if (!PK_ENABLED) return () => {};
  const t = setInterval(() => {
    try {
      const s = load(); if (!s || !s.scn || !s.want || !document.body.classList.contains('ms-sphere')) return;     // only inside the issue scenario
      const d = getDraft ? getDraft() : null;
      const el = (d && d.element) || (window.__ssPopId ? String(window.__ssPopId) : '');
      if (el !== (s.element || '') || (d && (d.text || '') !== (s.text || '')) || (d && (d.priority || '') !== (s.priority || ''))) { s.element = el || s.element; if (d) { s.text = d.text || s.text; s.priority = d.priority || s.priority; } s.at = Date.now(); save(s); }
      if (Date.now() - (s.touch || 0) > ACTIVE) return;            // Sina is not busy with this page any more
      const sph = window.__ssSph || {};
      if (sph.open === s.want) {                                   // open: do nothing
        if (s.closed) { s.closed = false; s.closes = 0; s.tries = 0; s.seen = true; save(s); log('page open again'); emit('resumed', pkMemory()); }
        else if (!s.seen) { s.seen = true; save(s); }
        return;
      }
      if (sph.open) return;                                        // the person is in another window (for example the model): never fight that
      if (s.closed || Date.now() < hold) return;                   // stopped, or still waiting after an open command
      if (s.seen) { s.closes = (s.closes || 0) + 1; s.seen = false; } else { s.tries = (s.tries || 0) + 1; }
      if ((s.closes || 0) >= 2 || (s.tries || 0) >= 2) { s.closed = true; save(s); log('page closed, stop', s.want); emit('closed', pkMemory()); return; }
      save(s); hold = Date.now() + 2500;
      log('page not open, opening', s.want, 'closes', s.closes || 0, 'tries', s.tries || 0);
      window.dispatchEvent(new CustomEvent('ss-sphere-open', { detail: { key: s.want, direct: true, replace: true } }));
    } catch (e) { /* ignore */ }
  }, 5000);
  return () => clearInterval(t);
}
