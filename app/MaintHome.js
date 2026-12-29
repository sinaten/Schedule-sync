'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

// Sina Maint home (phase 1): four sections, drilling down to equipment. Everyone sees everything for now; per-user access comes next.
// The old Sites page stays one tap away (/?all=1). Nothing here changes any existing page.
const S = {
  mech: { n: 'Mechanical', img: 'mech', cats: { hvac: { n: 'HVAC', l: ['Ducts', 'Dampers', 'Coils', 'Fans'] }, pip: { n: 'Piping', l: ['Flanges and joints', 'Welding', 'Valves'] } } },
  elec: { n: 'Electrical', img: 'elec', cats: { pow: { n: 'Power distribution', l: ['Panels', 'Transformers', 'Wiring and cables'] }, ctl: { n: 'Control and automation', l: ['PLC', 'Sensors'] }, tray: { n: 'Cable tray', l: ['Straight sections', 'Fittings', 'Covers'] } } },
  sup: { n: 'Support', img: 'sup', flat: 1, cats: { sup: { n: 'Support', l: ['Base tracks', 'Hangers', 'Anchors', 'Pipe supports', 'Duct supports'] } } },
  equip: { n: 'Equipment', img: 'equip', eq: 1, groups: [
    { n: 'Mechanical equipment', l: [['Chiller', 'chiller'], ['AHU', 'ahu'], ['Booster Pump', 'pump']] },
    { n: 'Electrical equipment', l: [['IMVG', 'imvg'], ['Vacuum Circuit Breaker', 'vcb'], ['Cradle', 'cradle'], ['Diesel Generator', 'gen']] },
  ] },
};
// Search index (used by MaintSearch): every machine and item with where it lives
export const maintIndex = () => {
  const out = [];
  for (const [dk, d] of Object.entries(S)) {
    if (d.eq) for (const g of d.groups) for (const [n, k] of g.l) out.push({ n, sub: g.n, img: k, d: 'equip', c: '', kind: 'Machine' });
    else for (const [ck, c] of Object.entries(d.cats)) { for (const x of c.l) out.push({ n: x, sub: d.n + ' › ' + c.n, img: 'c-' + ck, d: dk, c: ck, kind: 'Item' }); }
  }
  return out;
};
const count = (d) => (d.eq ? d.groups.reduce((a, g) => a + g.l.length, 0) : Object.values(d.cats).reduce((a, c) => a + c.l.length, 0));
const MODELS = [{ id: 'susol', n: 'Susol VH 4000A', d: '17.5 kV · 50 kA · P275' }, { id: 'ul12', n: 'UL UVH 1200–2000A', d: '38 kV · 31.5–40 kA · P300' }, { id: 'ul30', n: 'UL UVH 3000A', d: '38 kV · 31.5–40 kA · P300' }];
const HAS_MODELS = { vcb: 1, cradle: 1 };
const FN = ['Drawings', 'Photos and Pictures', 'Tools', 'Checklist'];
const FH = ['Add PDF plans and drawings', 'Add photos and pictures', 'Add the tools needed', 'Add checklist steps'];
const PAGES = { vcb: 'Vacuum Circuit Breaker', imvg: 'IMVG', cradle: 'Cradle' };
const KEY = 'maint_recent_v1';
const readRec = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const when = (t) => { const d = Math.floor((Date.now() - t) / 86400000); if (d <= 0) return new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); return d === 1 ? 'Yesterday' : new Date(t).toLocaleDateString([], { weekday: 'short' }); };
const css = `
.mh{max-width:560px;margin:0 auto}
.mh h1{margin:4px 0 2px}.mh .sb{color:var(--mut);font-size:14px;margin-bottom:14px}
.mh .mhh{position:sticky;top:var(--ms-hh,60px);z-index:5;padding:6px 8px 16px;margin:0 -8px 0;background:linear-gradient(to bottom,color-mix(in srgb,var(--bgc,#e8ebee) 82%,transparent) 68%,transparent)}@media (min-width:900px){.mh .mhh{top:54px}}
.mh .bk{background:none;border:0;color:var(--mut);font:inherit;cursor:pointer;padding:4px 0;margin-bottom:6px}
.mh .g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.mh .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.mh .t{background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);box-shadow:0 1px 0 rgba(255,255,255,.5) inset;border:1px solid var(--line);border-radius:18px;padding:14px 8px 12px;text-align:center;cursor:pointer;font:inherit;color:var(--ink);display:block;width:100%}
.mh .t b{display:block;font-size:15px;line-height:1.2}.mh .t small{display:block;color:var(--mut);font-size:12px;margin-top:3px}
.mh .g2 .t img{width:100%;height:96px;object-fit:contain;margin-bottom:10px}
.mh .g3 .t{padding:10px 4px}.mh .g3 .t b{font-size:12.5px}.mh .g3 .t small{font-size:10px}.mh .g3 .t img{width:100%;height:62px;object-fit:contain;margin-bottom:8px}
.mh .fwrap{display:flex;flex-direction:column;min-height:calc(100vh - 300px)}.mh .f4{margin-top:auto;display:grid;grid-template-columns:repeat(4,1fr);justify-items:center;gap:6px;padding-bottom:14px;width:100%;max-width:560px;align-self:center}.mh .fb{background:none;border:0;padding:0;font:inherit;color:var(--ink);cursor:pointer;text-align:center;width:100%}.mh .fb img{width:60px;height:auto;display:block;margin:0 auto 4px}.mh .fb img.id{display:none}body.app-dark .mh .fb img.il{display:none}body.app-dark .mh .fb img.id{display:block}.mh .fb span{display:block;font-size:11.5px;font-weight:600;line-height:1.2}@media (min-width:700px){.mh .fb img{width:83px}}@media (min-width:1100px){.mh .fb img{width:96px}}
.mh .id{display:none}body.app-dark .mh .bk,body.app-dark .mh .sb,body.app-dark .mh .old{color:#fff}body.app-dark .mh .t,body.app-dark .mh .list{background:rgba(255,255,255,.045);box-shadow:0 1px 0 rgba(255,255,255,.1) inset}body.app-dark .mh .il{display:none}body.app-dark .mh .id{display:block}
.mh .gh{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);margin:16px 4px 8px}
.mh .list{background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.mh .row{display:flex;justify-content:space-between;align-items:center;padding:13px 14px;border:0;border-top:1px solid var(--line);background:none;width:100%;font:inherit;color:var(--ink);text-align:left}
.mh .row:first-child{border-top:0}.mh .row small{display:block;color:var(--mut);font-size:12px}
.mh .ci img{object-fit:contain;display:block;margin:0 auto}.mh .ci img.id{display:none}body.app-dark .mh .ci img.il{display:none}body.app-dark .mh .ci img.id{display:block}.mh .ci.big img{width:100%;height:72px;margin-bottom:10px}.mh .ri{width:44px;flex:0 0 44px;margin-right:12px}.mh .ri img{width:44px;height:36px;object-fit:contain}.mh .ri .il,.mh .ri .id{width:44px;height:36px;object-fit:contain}.mh .row{cursor:pointer}.mh .ri img.id{display:none}body.app-dark .mh .ri img.il{display:none}body.app-dark .mh .ri img.id{display:block}.mh .row{justify-content:flex-start}@media (min-width:900px) and (orientation:landscape){.mh{max-width:none;margin-left:calc(50% - 50vw + 44px);margin-right:calc(50% - 50vw + 44px)}.mh .g2,.mh .g3,.mh .list,.mh .gh{width:min(560px,100%);margin-left:auto;margin-right:auto}.mh .gh{margin-top:16px}}
.mh .jobc{display:flex;align-items:center;gap:12px;width:100%;margin-top:10px;padding:10px 14px;text-align:left;font:inherit;color:var(--ink);cursor:pointer;background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--line);border-radius:18px;box-shadow:0 1px 0 rgba(255,255,255,.5) inset}
body.app-dark .mh .jobc{background:rgba(255,255,255,.045);box-shadow:0 1px 0 rgba(255,255,255,.1) inset}
.mh .jl{width:60px;height:60px;flex:0 0 60px}.mh .jl img{width:60px;height:60px;object-fit:contain}.mh .jl img.id{display:none}body.app-dark .mh .jl img.il{display:none}body.app-dark .mh .jl img.id{display:block}
.mh .jt{flex:1;min-width:0}.mh .jt small{display:block;font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--mut)}.mh .jt b{display:block;font-size:16px;line-height:1.25}.mh .jt em{display:block;font-style:normal;font-size:12.5px;color:var(--mut)}.mh .jg{font-size:22px;color:var(--mut)}
.mh .afm{padding:12px;display:flex;flex-direction:column;gap:8px;background:rgba(255,255,255,.2)}.mh .afm select,.mh .afm input{font:inherit;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.5);color:#141413}.mh .afb{display:flex;gap:8px;flex-wrap:wrap}.mh .afb button{font:inherit;padding:8px 12px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.5);color:#141413;cursor:pointer}
.mh .msr{display:flex;align-items:center;gap:8px;padding:0 14px;margin-bottom:12px;border-radius:14px;background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--line);color:var(--mut)}.mh .msr input{flex:1;border:0;background:none;outline:0;color:var(--ink);font:inherit;font-size:15px;padding:11px 0}body.app-dark .mh .msr{background:rgba(255,255,255,.045)}.mh .g2 .t small{font-size:11.5px}
.mh .imodel{height:200px;border-radius:18px;border:1px solid var(--line);background:linear-gradient(160deg,#2b3138,#12151a);color:#cfd6dd;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:16px;gap:6px}.mh .imodel b{font-size:15px}.mh .imodel span{font-size:12.5px;color:#8a95a1}
.mh .mpc{cursor:pointer;background:rgba(255,255,255,.02)!important;-webkit-backdrop-filter:blur(1.5px)!important;backdrop-filter:blur(1.5px)!important;box-shadow:0 1px 0 rgba(255,255,255,.35) inset!important}body.app-dark .mh .mpc{background:rgba(255,255,255,.015)!important}.mh .mpc img{width:100%;height:96px;object-fit:contain;margin:0 auto 10px;display:block}.mh .mpc img.id{display:none}body.app-dark .mh .mpc img.il{display:none}body.app-dark .mh .mpc img.id{display:block}.mh .imf{width:100%;height:56vh;min-height:340px;border:1px solid var(--line);border-radius:18px;background:#151a21;display:block}.mh .idd button.row{cursor:pointer}.mh .iar{color:var(--mut);transition:.2s}.mh .idd.open .iar{transform:rotate(180deg)}.mh .ifr{width:100%;height:640px;border:0;border-top:1px solid var(--line);display:block;background:#0d1117}
.mh .old{display:block;margin-top:22px;text-align:center;color:var(--mut);font-size:14px}
`;
const CI = ({ k, big }) => (<span className={big ? 'ci big' : 'ci'}><img className="il" src={`/maint/c-${k}-light.png`} alt="" /><img className="id" src={`/maint/c-${k}-dark.png`} alt="" /></span>);
const Img = ({ k }) => (<><img className="il" src={`/maint/${k}-light.png`} alt="" /><img className="id" src={`/maint/${k}-dark.png`} alt="" /></>);
// IMVG > Electrical page: model first, then a Drawing dropdown (PDF, Equipment library, Feeder 1), then the 4 folders
// set to true to bring the 3D panel model back on IMVG > Electrical
const SHOW_PANEL_V4 = true; // Version-4 3D panel + wiring drawing inside Main Panel (set false to hide)
const SHOW_PANEL_MODEL = false; // 3D model hidden inside Main Panel (waiting for the new model folder)
// glass card with the Main Panel picture on IMVG > Electrical (set false to hide)
const SHOW_PANEL_CARD = true;
// set to true to bring the Drawing dropdown back on IMVG > Electrical
const SHOW_DRAWING_DD = true; // shown only inside Main Panel
function ImvgElec({ onFolder }) {
  const [dd, setDd] = useState(false);
  const [po, setPo] = useState(false);
  const [it, setIt] = useState('');
  const mf = useRef(null);
  const df = useRef(null);
  // the model and the drawing talk to each other: a tap on one lights up the same device / wire number on the other
  useEffect(() => {
    const h = (e) => {
      const m = e.data; if (!m || !m.sw) return;
      const mw = mf.current && mf.current.contentWindow; const dw = df.current && df.current.contentWindow;
      if (e.source === mw && dw) dw.postMessage(m, '*'); else if (e.source === dw && mw) mw.postMessage(m, '*');
    };
    window.addEventListener('message', h);
    return () => window.removeEventListener('message', h);
  }, []);
  return (
    <div className="fwrap">
      {SHOW_PANEL_CARD && po && <button type="button" className="bk" onClick={() => setPo(false)}>‹ Main Panel</button>}
      {SHOW_PANEL_CARD && !po && (
        <div className="g2">
          <button type="button" className="t mpc" onClick={() => setPo(!po)}>
            <img className="il" src="/maint/main-panel-light.png" alt="Main Panel" />
            <img className="id" src="/maint/main-panel-dark.png" alt="Main Panel" />
            <b>Main Panel</b>
            <small>tap to open</small>
          </button>
        </div>
      )}
      {SHOW_PANEL_MODEL && (!SHOW_PANEL_CARD || po) && <div className="gh">Model</div>}
      {SHOW_PANEL_V4 && (!SHOW_PANEL_CARD || po) && <iframe allowTransparency="true" style={{ height: '88vh', width: '100%', border: 0, background: 'transparent', display: 'block', position: 'relative', zIndex: 7 }} title="Main Panel 3D + drawing" src="/maint/panel-v4.html" />}
      {SHOW_PANEL_MODEL && (!SHOW_PANEL_CARD || po) && <iframe ref={mf} className="imf" title="IMVG electrical model" src="/maint/panel-model.html" />}
      {SHOW_DRAWING_DD && (!SHOW_PANEL_CARD || po) && (<>
      <div className="gh">Drawing</div>
      <div className={'list idd' + (dd ? ' open' : '')}>
        <button type="button" className="row" onClick={() => setDd(!dd)}><div style={{ flex: 1 }}>Drawing<small>SPSO-4571.8 · 38 sheets</small></div><span className="iar">▾</span></button>
        {dd && (<>
          <button type="button" className="row" onClick={() => setIt(it === 'p3' ? '' : 'p3')}><div style={{ flex: 1 }}>Section 1 Main three-line (sheet 3)<small>Tap a device or wire number: it lights up in the model above</small></div></button>
          {it === 'p3' && <iframe ref={df} className="ifr" style={{ height: '70vh' }} title="Sheet 3" src="/maint/panel-drawing.html" />}
          <button type="button" className="row" onClick={() => setIt(it === 'pdf' ? '' : 'pdf')}><div style={{ flex: 1 }}>Electrical drawings (PDF)<small>All 38 sheets</small></div></button>
          {it === 'pdf' && <div className="row"><div style={{ flex: 1 }}>Nothing added yet<small>The PDF is added here next</small></div></div>}
          <button type="button" className="row" onClick={() => setIt(it === 'lib' ? '' : 'lib')}><div style={{ flex: 1 }}>Equipment library<small>Tap a symbol for its parameters and tag numbers</small></div></button>
          {it === 'lib' && <iframe className="ifr" title="Equipment library" src="/maint/equipment-library.html" />}
          <button type="button" className="row" onClick={() => setIt(it === 'f1' ? '' : 'f1')}><div style={{ flex: 1 }}>Feeder 1 live diagram<small>Wires change colour with energized state</small></div></button>
          {it === 'f1' && <iframe className="ifr" title="Feeder 1" src="/maint/feeder1-diagram.html" />}
        </>)}
      </div>
      </>)}
      {(!SHOW_PANEL_CARD || po) && <div className="f4">{FN.map((n, i) => (<button key={n} type="button" className="fb" onClick={() => onFolder(i)}><img className="il" src={'/maint/fol/f' + i + '-l.png'} alt="" /><img className="id" src={'/maint/fol/f' + i + '-d.png'} alt="" /><span>{n}</span></button>))}</div>}
    </div>
  );
}
export default function MaintHome() {
  const [rec, setRec] = useState([]);
  const [td, setTd] = useState({ job: null, admin: false, users: [] });
  const [af, setAf] = useState(null);
  const loadTd = () => fetch('/api/maint-today', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : (setTd((t) => ({ ...t, err: 'Today\'s job: error ' + r.status })), null))).then((j) => { if (j) setTd({ job: j.job || null, admin: !!j.admin, users: j.users || [] }); }).catch(() => {});
  useEffect(() => { setRec(readRec()); loadTd(); }, []);
  // a result picked in the Search popup: remember it as recently opened and go to its place
  useEffect(() => {
    const go = (p) => { if (!p || !p.n) return; setM(''); setS(''); setFo(null); setMod(''); setQ(''); const pk = Object.keys(PAGES).find((k) => PAGES[k] === p.n); if (pk) { setD('equip'); setC(''); setM(pk); return; } push(p.n, p.sub, p.img); setD(p.d || ''); setC(p.c || ''); };
    try { const raw = sessionStorage.getItem('maint_pick'); if (raw) { sessionStorage.removeItem('maint_pick'); go(JSON.parse(raw)); } } catch {}
    const f = (e) => go(e.detail);
    window.addEventListener('maint-pick', f);
    return () => window.removeEventListener('maint-pick', f);
  }, []);
  const saveTd = async (clear) => { const r = await fetch('/api/maint-today', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(clear ? { username: af.username, clear: true } : af) }); if (r.ok) { setAf(null); loadTd(); } else { const j = await r.json().catch(() => ({})); alert(j.error || 'Could not save'); } };
  const openJob = () => { const j = td.job; if (!j) return; push(j.title, "Today's job" + (j.machine ? ' · ' + j.machine : ''), 'orb'); setD('equip'); };
  const push = (n, sub, img) => { const r = [{ n, sub, img, t: Date.now() }, ...readRec().filter((x) => x.n !== n || x.sub !== sub)].slice(0, 8); try { localStorage.setItem(KEY, JSON.stringify(r)); } catch {} setRec(r); };
  const [d, setD] = useState('');
  const [c, setC] = useState('');
  const [m, setM] = useState('');
  const [s, setS] = useState('');
  const [mod, setMod] = useState('');
  const [fo, setFo] = useState(null);
  const [q, setQ] = useState('');
  const MD = MODELS.find((x) => x.id === mod);
  const D = d ? S[d] : null;
  const back = () => { if (fo !== null) setFo(null); else if (s) setS(''); else if (mod) setMod(''); else if (m) { setM(''); setQ(''); } else if (c) setC(''); else setD(''); };
  const title = fo !== null ? FN[fo] : s ? (s === 'mech' ? 'Mechanical' : 'Electrical') : mod ? MD.n : m ? PAGES[m] : c ? D.cats[c].n : D ? D.n : 'Maintenance';
  const sub = fo !== null ? (s === 'mech' ? 'Mechanical' : 'Electrical') + ' · ' + (MD ? MD.n : PAGES[m]) : s ? (MD ? MD.n + ' · ' : '') + PAGES[m] : mod ? PAGES[m] + ' · Choose a section' : m ? (HAS_MODELS[m] ? 'Choose a model' : 'Choose a section') : c ? 'Choose an item' : D ? (D.eq ? 'Choose a machine' : D.flat ? 'Choose an item' : 'Choose a category') : 'Pick a section';
  let body;
  if (!D) {
    body = (<div className="g2">{Object.entries(S).map(([k, x]) => (<button key={k} className="t" onClick={() => { setD(k); if (x.flat) setC('sup'); }}><Img k={x.img} /><b>{x.n}</b><small>{count(x)} items</small></button>))}</div>);
  } else if (m && HAS_MODELS[m] && !mod) {
    const ql = q.toLowerCase(); const L = MODELS.filter((x) => (x.n + ' ' + x.d).toLowerCase().includes(ql));
    body = (<><div className="msr"><span>⌕</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search model, kV, amps" /></div>{L.length ? <div className="g2">{L.map((x) => (<div key={x.id} className="t" onClick={() => setMod(x.id)}><Img k={m} /><b>{x.n}</b><small>{x.d}</small></div>))}</div> : <div className="old">No model found</div>}</>);
  } else if (m === 'imvg' && s === 'elec' && fo === null) {
    body = <ImvgElec onFolder={setFo} />;
  } else if (m && s && HAS_MODELS[m] && fo === null) {
    body = (<div className="fwrap"><div className="f4">{FN.map((n, i) => (<button key={n} type="button" className="fb" onClick={() => setFo(i)}><img className="il" src={'/maint/fol/f' + i + '-l.png'} alt="" /><img className="id" src={'/maint/fol/f' + i + '-d.png'} alt="" /><span>{n}</span></button>))}</div></div>);
  } else if (m && s) {
    body = (<div className="list"><div className="row"><div style={{ flex: 1 }}>{fo !== null ? 'Nothing here yet' : 'Nothing added yet'}<small>{fo !== null ? FH[fo] : 'Content for this section comes next'}</small></div></div></div>);
  } else if (m) {
    const open = (k) => { setS(k); push((m === 'vcb' ? 'VCB' : PAGES[m]) + ' · ' + (k === 'mech' ? 'Mechanical' : 'Electrical'), MD ? MD.n : PAGES[m], m + '-' + k); };
    body = (<div className="g2"><button className="t" onClick={() => open('mech')}><Img k={m + '-mech'} /><b>Mechanical</b><small>spring, linkage</small></button><button className="t" onClick={() => open('elec')}><Img k={m + '-elec'} /><b>Electrical</b><small>coil, wiring</small></button></div>);
  } else if (D.eq) {
    body = D.groups.map((g) => (<div key={g.n}><div className="gh">{g.n}</div><div className="g2">{g.l.map(([n, k]) => (<div key={n} className="t" onClick={() => (PAGES[k] ? setM(k) : push(n, g.n, k))}><Img k={k} /><b>{n}</b><small>{HAS_MODELS[k] ? MODELS.length + ' models' : 'mech + elec'}</small></div>))}</div></div>));
  } else if (c) {
    body = (<div className="list">{D.cats[c].l.map((x) => (<div key={x} className="row" onClick={() => push(x, D.n + ' › ' + D.cats[c].n, 'c-' + c)}><span className="ri"><CI k={c} /></span><div style={{ flex: 1 }}>{x}<small>{D.n}</small></div><span style={{ color: 'var(--mut)' }}>›</span></div>))}</div>);
  } else {
    body = (<div className="g2">{Object.entries(D.cats).map(([k, x]) => (<button key={k} className="t" onClick={() => setC(k)}><CI k={k} big /><b>{x.n}</b><small>{x.l.length} items</small></button>))}</div>);
  }
  return (
    <div className="mh">
      <style>{css}</style>
      <div className="mhh">
        {D && <button className="bk" onClick={back}>‹ Back</button>}
        <h1>{title}</h1>
        <div className="sb">{sub}</div>
        {!D && (td.job ? (<button type="button" className="jobc" onClick={openJob}><span className="jl"><img className="il" src="/maint/orb-light.png" alt="" /><img className="id" src="/maint/orb-dark.png" alt="" /></span><span className="jt"><small>TODAY'S JOB</small><b>{td.job.title}</b><em>{[td.job.machine, td.job.place].filter(Boolean).join(' · ')}</em></span><span className="jg">›</span></button>) : (<div className="jobc"><span className="jl"><img className="il" src="/maint/orb-light.png" alt="" /><img className="id" src="/maint/orb-dark.png" alt="" /></span><span className="jt"><small>TODAY'S JOB</small><b>Not assigned</b></span></div>))}
      </div>
      {body}
      {!D && rec.length > 0 && (<><div className="gh">Recently opened</div><div className="list">{rec.slice(0, 4).map((r) => (<div key={r.n} className="row"><span className="ri">{r.img === 'orb' ? <span className="ci"><img className="il" src="/maint/orb-light.png" alt="" /><img className="id" src="/maint/orb-dark.png" alt="" /></span> : r.img.startsWith('c-') ? <CI k={r.img.slice(2)} /> : <Img k={/^(vcb|imvg|cradle)-(mech|elec)$/.test(r.img) ? r.img + '-sm' : r.img} />}</span><div style={{ flex: 1 }}>{r.n}<small>{r.sub}</small></div><span style={{ color: 'var(--mut)', fontSize: 12, whiteSpace: 'nowrap', marginLeft: 8 }}>{when(r.t)}</span></div>))}</div></>)}
      {!D && <Link className="old" href="/?all=1">Sites and jobs</Link>}
    </div>
  );
}
