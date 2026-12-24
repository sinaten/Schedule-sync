'use client';
import { useEffect, useRef, useState } from 'react';
import { maintIndex } from './MaintHome';

// Search popup of Sina Maint: opens over the current page from the bottom bar, stays above the keyboard, types or listens, finds machines and items, and the pick goes to "Recently opened".
const SYN = {
  breaker: 'vacuum circuit breaker vcb circuit', circuit: 'vacuum circuit breaker vcb', vcb: 'vacuum circuit breaker', closing: 'vacuum circuit breaker', trip: 'vacuum circuit breaker',
  cooling: 'chiller ahu', cold: 'chiller', refrigerant: 'chiller', chilled: 'chiller', air: 'ahu ducts dampers fans', handler: 'ahu', filter: 'ahu',
  pump: 'booster pump', pressure: 'booster pump', generator: 'diesel generator', diesel: 'diesel generator', power: 'imvg panels transformers generator', backup: 'diesel generator',
  wire: 'wiring and cables', wires: 'wiring and cables', wiring: 'wiring and cables', cable: 'wiring and cables cable tray', cables: 'wiring and cables cable tray',
  bolt: 'flanges and joints', bolts: 'flanges and joints', flange: 'flanges and joints', leak: 'flanges and joints valves', weld: 'welding', valve: 'valves',
  duct: 'ducts duct supports', hanger: 'hangers', anchor: 'anchors', support: 'hangers anchors pipe supports duct supports base tracks', panel: 'panels', transformer: 'transformers',
  sensor: 'sensors', plc: 'plc control', tray: 'straight sections fittings covers',
};
const words = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]+/g, ' ').split(/\s+/).filter((w) => w.length > 1 && w !== 'and' && w !== 'the' && w !== 'is' && w !== 'my' && w !== 'not');
const lev = (a, b) => { if (Math.abs(a.length - b.length) > 1) return 9; const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
export const searchMaint = (q) => {
  const toks = words(q);
  if (!toks.length) return [];
  const ex = new Set(toks);
  for (const t of toks) for (const k of Object.keys(SYN)) if (t.startsWith(k.slice(0, Math.max(4, k.length - 1))) || k.startsWith(t) && t.length > 3) for (const w of words(SYN[k])) ex.add(w);
  const direct = new Set(toks);
  return maintIndex().map((it) => {
    const hay = words(it.n + ' ' + it.sub); let sc = 0;
    for (const w of ex) {
      const isD = direct.has(w);
      if (hay.some((h) => h === w || (w.length > 3 && w.startsWith(h) && h.length > 3) || h.startsWith(w) && (w.length > 3 || isD))) sc += isD ? 3 : 1;
      else if (isD && w.length >= 5 && hay.some((h) => lev(h, w) <= 1)) sc += 2; // a small typing mistake (chiler, brekaer)
    }
    if (it.kind === 'Machine') sc += sc ? 0.5 : 0;
    return { it, sc };
  }).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, 6).map((x) => x.it);
};
const css = `
.ms2-dim{position:fixed;inset:0;z-index:43;background:rgba(0,0,0,.35)}
.ms2{position:fixed;z-index:44;left:50%;transform:translateX(-50%);width:min(520px,calc(100% - 16px));border-radius:24px;padding:16px;background:var(--bgc,#e2e5e9);color:var(--ink,#1b1f24);box-shadow:0 10px 30px rgba(0,0,0,.28);overflow:auto;border:1px solid rgba(128,128,128,.25)}
.ms2-kb-x{}@media (max-width:767px){body.ms2-kb .at{display:none!important}}
.ms2 h3{margin:0 0 8px;font-size:20px}
.ms2 .sbx{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.55);border:1px solid rgba(0,0,0,.12);border-radius:18px;padding:6px 8px 6px 14px}
.ms2 input{flex:1;min-width:0;border:0;background:none;font:inherit;font-size:16px;color:inherit;outline:0;padding:8px 0}
.ms2 .mic{width:42px;height:42px;border-radius:50%;border:1px solid rgba(0,0,0,.15);background:rgba(255,255,255,.7);color:#3a4654;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;flex:none}
.ms2 .mic.on{background:#7d8a99;color:#fff;box-shadow:0 0 0 6px rgba(125,138,153,.3)}
.ms2 .msg{margin:10px 0;padding:10px 12px;border-radius:16px;background:rgba(255,255,255,.4);border:1px solid rgba(0,0,0,.1);font-size:13.5px}
.ms2 .rl{max-height:204px;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;margin:0 -4px;padding:0 4px}.ms2 .rc{display:flex;gap:12px;align-items:center;margin:8px 0;padding:10px 12px;border-radius:16px;background:rgba(255,255,255,.4);border:1px solid rgba(0,0,0,.1);cursor:pointer;width:100%;text-align:left;font:inherit;color:inherit}
.ms2 .rc img{width:54px;height:40px;object-fit:contain;flex:none}.ms2 .rc img.id{display:none}.ms2 .rc small{display:block;opacity:.6}
.ms2 .gh2{font-size:12px;letter-spacing:.08em;opacity:.6;margin:12px 0 4px}.ms2 .chip{display:inline-block;margin:3px 4px 3px 0;padding:6px 10px;border-radius:14px;background:rgba(0,0,0,.07);font-size:13px;cursor:pointer;border:0;color:inherit;font-family:inherit}
body.app-dark .ms2{border-color:rgba(255,255,255,.14)}body.app-dark .ms2 .sbx,body.app-dark .ms2 .msg,body.app-dark .ms2 .rc{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.14)}body.app-dark .ms2 .chip{background:rgba(255,255,255,.1)}body.app-dark .ms2 .mic{background:rgba(255,255,255,.12);color:#eef1f4;border-color:rgba(255,255,255,.2)}
body.app-dark .ms2 .rc img.il{display:none}body.app-dark .ms2 .rc img.id{display:block}
`;
const imgPair = (k) => (k.startsWith('c-') ? [`/maint/${k}-light.png`, `/maint/${k}-dark.png`] : [`/maint/${k}-light.png`, `/maint/${k}-dark.png`]);
export default function MaintSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [kb, setKb] = useState(0);
  const [lis, setLis] = useState(false);
  const [note, setNote] = useState('');
  const [foc, setFoc] = useState(false);
  const inp = useRef(null), rec = useRef(null);
  useEffect(() => {
    const t = () => setOpen((o) => !o);
    window.addEventListener('maint-search-toggle', t);
    return () => window.removeEventListener('maint-search-toggle', t);
  }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent('maint-search-state', { detail: open })); if (!open) { setQ(''); setNote(''); setKb(0); try { rec.current && rec.current.stop(); } catch {} setLis(false); } else setTimeout(() => { try { inp.current && inp.current.focus(); } catch {} }, 60); }, [open]);
  useEffect(() => {
    const vv = window.visualViewport; if (!vv || !open) return undefined;
    const f = () => setKb(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    f(); vv.addEventListener('resize', f); vv.addEventListener('scroll', f);
    return () => { vv.removeEventListener('resize', f); vv.removeEventListener('scroll', f); };
  }, [open]);
  // while the keyboard is up the bottom bar stays hidden (it is under the keyboard, not between the keyboard and the popup)
  const typing = foc || kb > 0;
  useEffect(() => { document.body.classList.toggle('ms2-kb', open && typing); return () => document.body.classList.remove('ms2-kb'); }, [open, typing]);
  const res = searchMaint(q);
  const pick = (it) => {
    const p = { n: it.n, sub: it.sub, img: it.img, d: it.d, c: it.c };
    setOpen(false);
    if (location.pathname === '/' && !location.search) window.dispatchEvent(new CustomEvent('maint-pick', { detail: p }));
    else { try { sessionStorage.setItem('maint_pick', JSON.stringify(p)); } catch {} location.href = '/'; }
  };
  const mic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setNote('Speech is not supported in this browser. Please type.'); return; }
    if (lis) { try { rec.current.stop(); } catch {} return; }
    const r = new SR(); rec.current = r; r.lang = 'en-US'; r.interimResults = true; r.continuous = false;
    r.onresult = (e) => { let t = ''; for (const x of e.results) t += x[0].transcript; setQ(t); };
    r.onerror = (e) => { setNote(e.error === 'not-allowed' ? 'Microphone is blocked. Allow it in the browser settings.' : 'Could not hear you. Try again or type.'); setLis(false); };
    r.onend = () => setLis(false);
    setNote(''); setLis(true); try { r.start(); } catch { setLis(false); }
  };
  if (!open) return null;
  const phone = typeof window !== 'undefined' && window.innerWidth < 768;
  const bottom = typing ? (kb > 0 ? kb + 12 : (phone ? 12 : 96)) : 96;
  return (
    <>
      <style>{css}</style>
      <div className="ms2-dim" onClick={() => setOpen(false)} />
      <div className="ms2" style={{ bottom: typing && (kb > 0 || phone) ? bottom + 'px' : 'calc(96px + env(safe-area-inset-bottom))', maxHeight: `calc(100dvh - ${bottom + 90}px)` }} role="dialog" aria-label="Search">
        <h3>Search</h3>
        <div className="sbx">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" style={{ opacity: 0.6, flex: 'none' }}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.5-4.5" /></svg>
          <input ref={inp} onFocus={() => setFoc(true)} onBlur={() => setFoc(false)} value={q} onChange={(e) => setQ(e.target.value)} placeholder={lis ? 'Listening… say what you need' : 'e.g. my breaker is not closing'} autoComplete="off" enterKeyHint="search" />
          <button type="button" className={'mic' + (lis ? ' on' : '')} onClick={mic} aria-label="Speak"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7" /></svg></button>
        </div>
        {note && <div className="msg">{note}</div>}
        {q.trim() && <div className="msg">{res.length ? (res.length > 1 ? `Is it one of these? (${res.length})` : 'Is this what you need?') : `Nothing found for “${q.trim()}”. Try other words.`}</div>}
        {res.length > 0 && <div className="rl">{res.map((it) => { const [l, d] = imgPair(it.img); return (<button type="button" key={it.n + it.sub} className="rc" onClick={() => pick(it)}><img className="il" src={l} alt="" /><img className="id" src={d} alt="" /><div style={{ flex: 1 }}><b>{it.n}</b><small>{it.sub}</small></div></button>); })}</div>}
        {!q.trim() && (<><div className="gh2">TRY</div>{['breaker', 'chiller', 'wiring', 'flange'].map((w) => <button type="button" key={w} className="chip" onClick={() => setQ(w)}>{w}</button>)}</>)}
      </div>
    </>
  );
}
