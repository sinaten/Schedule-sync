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
// second card "Panel 2": native imvg-panel2 component (Version 6), no iframe (set false to hide)
const SHOW_PANEL2 = true;
function p2AddSettings(el) {
  // adds a "Settings" button next to "Test wiring diagram" inside the component's own top bar
  const put = () => {
    const sr = el.shadowRoot; if (!sr) return;
    const t = sr.getElementById('openTestSheet'); if (!t || sr.getElementById('p2SettingsBtn')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'p2SettingsBtn'; b.className = t.className; b.title = 'Panel & drawing tools'; b.setAttribute('aria-label', 'Panel & drawing tools');
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg><span style="margin-left:6px">Settings</span>';
    b.addEventListener('click', () => { if (el.command) el.command('settings'); });
    t.insertAdjacentElement('afterend', b);
  };
  const start = () => { put(); if (el.shadowRoot) new MutationObserver(put).observe(el.shadowRoot, { childList: true, subtree: true }); };
  if (customElements.get('imvg-panel2')) start(); else customElements.whenDefined('imvg-panel2').then(start);
}

function p2AddPip(el) {
  // picture-in-picture: one view big, the other small in the corner; double-click the small one to swap (like a video call)
  const put = () => {
    const sr = el.shadowRoot; if (!sr) return;
    const root = sr.querySelector('.p2-content'); if (!root || sr.getElementById('p2PipBtn')) return;
    const st = document.createElement('style'); st.id = 'p2PipCss';
    st.textContent = '.p2-content{padding-top:var(--p2bar,46px)!important;box-sizing:border-box}.p2-content.pip{display:block!important;position:relative;overflow:visible!important;height:max(420px,calc(100dvh - 170px))}.p2-content.pip.bm #stage{overflow:visible!important}.p2-content.pip #grip{display:none!important}.p2-content.pip #stage,.p2-content.pip #diagram{position:absolute!important;margin:0!important;transition:all .28s ease}'
      + '.p2-content.pip.bm #stage,.p2-content.pip.bd #diagram{inset:var(--p2bar,46px) 0 0 0!important;width:auto!important;height:auto!important;z-index:1}'
      + '.p2-content.pip.bm #diagram{inset:auto 0 0 auto!important;width:1100px!important;height:620px!important;transform:scale(var(--kd,.33))!important;transform-origin:100% 100%;z-index:4;overflow:hidden!important;border-radius:36px;box-shadow:0 8px 26px rgba(20,20,19,.3);outline:3px solid rgba(255,255,255,.7);cursor:pointer}'
      + '.p2-content.pip.bd #stage{inset:auto 0 0 auto!important;width:1000px!important;height:700px!important;transform:scale(var(--ks,.36))!important;transform-origin:100% 100%;z-index:4;overflow:hidden!important;border-radius:36px;box-shadow:0 8px 26px rgba(20,20,19,.3);outline:3px solid rgba(255,255,255,.7);cursor:pointer}'
      + '.p2-content.pip.bm #diagram>*,.p2-content.pip.bd #stage>*{pointer-events:none!important}#p2PipBtn{display:none!important;position:absolute;bottom:12px;left:12px;z-index:6;border:1px solid rgba(255,255,255,.6);background:rgba(255,255,255,.35);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-radius:14px;padding:4px 12px;font:inherit;font-size:12.5px;cursor:pointer;color:inherit}';
    sr.appendChild(st);
    window.addEventListener('resize', () => { if (root.isConnected) scale(); });
    const redraw = () => { window.dispatchEvent(new Event('resize')); setTimeout(() => { window.dispatchEvent(new Event('resize')); const f = sr.getElementById(root.classList.contains('bd') ? 'fit' : 'home'); if (f) f.click(); }, 320); };
    const scale = () => { const w = Math.min(root.clientWidth * 0.36, 360); root.style.setProperty('--kd', w / 1100); root.style.setProperty('--ks', w / 1000); };
const ICON = {
      '': '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="6.8" r="4.6"/><rect x="2.5" y="14.2" width="19" height="7" rx="2"/></svg>',
      bd: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4" width="19" height="16" rx="2.5"/><circle cx="17" cy="15.6" r="3.4" fill="currentColor" fill-opacity=".3"/></svg>',
      bm: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><circle cx="11.2" cy="11.2" r="8.4"/><rect x="14" y="14" width="7.6" height="7.6" rx="1.8" fill="currentColor" fill-opacity=".3"/></svg>' };
    const TITLE = { '': 'Picture view: drawing large, 3D small', bd: 'Drawing large, 3D small: tap to make 3D large', bm: '3D large, drawing small: tap to make the drawing large' };
    const icon = (mode) => { const sw = sr.getElementById('p2PipSwap'); if (sw) { sw.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H5a1 1 0 00-1 1v4M20 15v4a1 1 0 01-1 1h-4M4.5 4.5l15 15"/></svg>'; sw.title = TITLE[mode || '']; sw.setAttribute('aria-label', TITLE[mode || '']); } };
        const set = (mode) => { scale(); icon(mode); if (mode) setTimeout(() => { try { el.style.scrollMarginTop = '70px'; el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { /* ignore */ } }, 50); root.classList.remove('pip', 'bm', 'bd'); if (mode) root.classList.add('pip', mode); btn.textContent = mode ? 'Exit picture view' : 'Picture view'; const pgEl = el.closest('[data-panel2-page]'); if (pgEl) { if (!document.getElementById('p2PipTitleCss')) { const ts = document.createElement('style'); ts.id = 'p2PipTitleCss'; ts.textContent = '[data-p2-pip-bd] [data-panel2-title]{visibility:hidden!important}'; document.head.appendChild(ts); } if (mode === 'bd') pgEl.setAttribute('data-p2-pip-bd', ''); else pgEl.removeAttribute('data-p2-pip-bd'); } redraw(); };
    const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'p2PipBtn'; btn.textContent = 'Picture view';
    btn.addEventListener('click', () => set(root.classList.contains('pip') ? '' : 'bm'));
    root.appendChild(btn);
    // two floating buttons, always visible at the top-right (below the corner controls): view swap + back to normal
    const fl = document.createElement('div'); fl.id = 'p2Float';
    const sw = document.createElement('button'); sw.type = 'button'; sw.id = 'p2PipSwap';
    sw.addEventListener('click', () => set(!root.classList.contains('pip') ? 'bd' : root.classList.contains('bd') ? 'bm' : 'bd'));
    const nb = document.createElement('button'); nb.type = 'button'; nb.id = 'p2PipNormal'; nb.title = 'Normal view: 3D on top, drawing below'; nb.setAttribute('aria-label', nb.title);
    nb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 12h18"/></svg>';
    nb.addEventListener('click', () => set(''));
    fl.append(sw, nb); root.appendChild(fl); icon('');
    // one tidy bar under the site header: the model's own buttons + our two
    const mv = () => { for (const q of ['.tagline', '.actions', '.modelnav']) { const x = sr.querySelector('#stage ' + q); if (x && x.parentNode !== fl) fl.insertBefore(x, sw); } };
    const mv2 = () => { const sb = sr.getElementById('scenarioBar'); const nav = sr.getElementById('pages'); if (!sb || !nav) return; let b2 = sr.getElementById('p2Bar2'); if (!b2) { b2 = document.createElement('div'); b2.id = 'p2Bar2'; nav.insertAdjacentElement('afterend', b2); } if (sb.parentNode !== b2) b2.appendChild(sb); };
    mv2();
    mv();
    const barFit = () => { root.style.setProperty('--p2bar', (fl.offsetHeight + 10) + 'px'); };
    barFit(); if (window.ResizeObserver) new ResizeObserver(barFit).observe(fl); setTimeout(barFit, 600);
    const fcss = document.createElement('style'); fcss.id = 'p2FloatCss';
    fcss.textContent = '#p2Float{position:absolute;top:4px;right:14px;left:14px;z-index:8;display:flex;flex-direction:row;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:8px;pointer-events:none}#p2Float>*{pointer-events:auto}#p2Float #max{display:none!important}#diagram:has(#p2Bar2 #scenarioBar:not([hidden])){grid-template-rows:auto auto minmax(0,1fr)!important}#p2Bar2{align-self:start;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0 10px;margin:0;background:transparent;position:relative;z-index:5}#p2Bar2:empty,#p2Bar2:has(#scenarioBar[hidden]){display:none}#p2Bar2 #scenarioBar,#p2Bar2 #scenarioBar .sLine{display:contents!important}#p2Bar2 #scenarioBar :is(button,input,label,span){white-space:nowrap}#p2Bar2 #scenarioBar[hidden]{display:none!important}#p2Float .tagline{position:static!important;inset:auto!important;transform:none!important;margin:0 6px 0 0!important;white-space:nowrap}#p2Float .actions,#p2Float .modelnav{position:static!important;inset:auto!important;transform:none!important;margin:0!important}#p2Float button{width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#454e56;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 3px 10px rgba(20,20,19,.15)}:host([theme=\"dark\"]) #p2Float button{background:rgba(37,40,45,.6);border-color:rgba(255,255,255,.2);color:#ebeef0}.p2-content:not(.pip) #p2PipNormal{opacity:.45}#bigDiagram{display:none!important}#pane #fit{display:none!important}';
    sr.appendChild(fcss);
    // Fit sheet moves into the drawing area, top-right corner, below the button row
    const pane = sr.getElementById('pane'), fit = sr.getElementById('fit');
    if (pane && fit) { const fs = document.createElement('style'); fs.id = 'p2FitCss'; fs.textContent = '#pane #fit{position:absolute!important;top:10px;right:10px;z-index:6}'; sr.appendChild(fs); pane.appendChild(fit); fit.title = 'Fit sheet'; fit.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H5a1 1 0 00-1 1v4M20 15v4a1 1 0 01-1 1h-4M4.5 4.5l15 15"/></svg>'; }
    const swap = (e) => { if (!root.classList.contains('pip')) return; const t = e.currentTarget; const small = root.classList.contains('bm') ? sr.getElementById('diagram') : sr.getElementById('stage'); if (t !== small) return; set(root.classList.contains('bm') ? 'bd' : 'bm'); };
    ['stage', 'diagram'].forEach((id) => sr.getElementById(id).addEventListener('dblclick', swap));
  };
  const start = () => { put(); if (el.shadowRoot) new MutationObserver(put).observe(el.shadowRoot, { childList: true }); };
  if (customElements.get('imvg-panel2')) start(); else customElements.whenDefined('imvg-panel2').then(start);
}

function p2AddTheme(el) {
  // dark mode: drawing card uses the site's own dark glass (no navy/blue bar)
  const put = () => {
    const sr = el.shadowRoot; if (!sr || sr.getElementById('p2ThemeCss')) return;
    const st = document.createElement('style'); st.id = 'p2ThemeCss';
    st.textContent = ':host([theme="dark"]) #diagram{background:rgba(206,212,220,.78)!important;border-color:rgba(255,255,255,.16)!important}'
      + ':host([theme="dark"]) #pages{background:rgba(37,40,45,.72)!important;-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);border-bottom:1px solid rgba(255,255,255,.16)!important;color:#ebeef0}'
      + ':host([theme="dark"]) #pages h2{color:#ebeef0!important}'
      + ':host([theme="dark"]) #pages :is(button,select,.sheetbox){background:rgba(255,255,255,.1)!important;color:#ebeef0!important;border-color:rgba(255,255,255,.2)!important}'
      + ':host([theme="dark"]) #pages #openTestSheet{background:rgba(255,255,255,.16)!important}:host([theme="dark"]) #pages :is(button,select) svg{color:#ebeef0!important;stroke:currentColor}:host([theme="dark"]) #pages select{background-image:none!important}';
    sr.appendChild(st);
  };
  const start = () => { put(); if (el.shadowRoot) new MutationObserver(put).observe(el.shadowRoot, { childList: true }); };
  if (customElements.get('imvg-panel2')) start(); else customElements.whenDefined('imvg-panel2').then(start);
}
function usePanel2() {
  const ref = useRef(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const base = '/maint/panel2-v6/';
    if (!document.querySelector('link[data-p2]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'panel2.css'; l.setAttribute('data-p2', '1'); document.head.appendChild(l); }
    if (!document.querySelector('script[data-p2]')) { const s = document.createElement('script'); s.src = base + 'panel2.js'; s.async = true; s.setAttribute('data-p2', '1'); document.head.appendChild(s); }
    const sync = () => setDark(document.body.classList.contains('app-dark'));
    sync();
    const mo = new MutationObserver(sync); mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, []);
  return [ref, dark];
}
// set to true to bring the Drawing dropdown back on IMVG > Electrical
const SHOW_DRAWING_DD = true; // shown only inside Main Panel
function ImvgElec({ onFolder }) {
  const [dd, setDd] = useState(false);
  const [po, setPo] = useState(false);
  const [p2, setP2] = useState(false);
  const [p2r, p2dark] = usePanel2();
  useEffect(() => { if (p2 && p2r.current) { p2AddSettings(p2r.current); p2AddPip(p2r.current); p2AddTheme(p2r.current); } }, [p2]);
  const p2cmd = (c) => { const el = p2r.current; if (el && el.command) el.command(c); };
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
            {SHOW_PANEL_CARD && !po && !p2 && (
        <div className="g2">
          <button type="button" className="t mpc" onClick={() => setPo(!po)}>
            <img className="il" src="/maint/main-panel-light.png" alt="Main Panel" />
            <img className="id" src="/maint/main-panel-dark.png" alt="Main Panel" />
            <b>Main Panel</b>
            <small>tap to open</small>
          </button>
          {SHOW_PANEL2 && (
            <button type="button" className="t mpc" onClick={() => setP2(true)}>
              <img className="il" src="/maint/main-panel-light.png" alt="Panel 2" />
              <img className="id" src="/maint/main-panel-dark.png" alt="Panel 2" />
              <b>Panel 2</b>
              <small>tap to open</small>
            </button>
          )}
        </div>
      )}
      {SHOW_PANEL_MODEL && (!SHOW_PANEL_CARD || po) && <div className="gh">Model</div>}
      {SHOW_PANEL2 && p2 && (<>
        <style>{'.mh:has([data-panel2-page]) .mhh{display:none}'}</style>
        <div data-panel2-page="" style={{ width: '100%' }}>
          <div data-panel2-title=""><button type="button" className="bk" onClick={() => setP2(false)}>‹ Back</button><h1>Electrical</h1><div className="sb">IMVG</div></div>
          <imvg-panel2 ref={p2r} theme={p2dark ? 'dark' : 'light'} style={{ display: 'block', width: '100%', '--panel2-height': '78vh' }} />
        </div>
      </>)}
      {SHOW_PANEL_V4 && !p2 && (!SHOW_PANEL_CARD || po) && <iframe allowTransparency="true" style={{ height: '88vh', width: '100%', border: 0, background: 'transparent', display: 'block', position: 'relative', zIndex: 7 }} title="Main Panel 3D + drawing" src="/maint/panel-v4.html" />}
      {SHOW_PANEL_MODEL && (!SHOW_PANEL_CARD || po) && <iframe ref={mf} className="imf" title="IMVG electrical model" src="/maint/panel-model.html" />}
      {SHOW_DRAWING_DD && !p2 && (!SHOW_PANEL_CARD || po) && (<>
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
      {(!SHOW_PANEL_CARD || po || p2) && <div className="f4" data-panel2-shelf="">{FN.map((n, i) => (<button key={n} type="button" className="fb" onClick={() => onFolder(i)}><img className="il" src={'/maint/fol/f' + i + '-l.png'} alt="" /><img className="id" src={'/maint/fol/f' + i + '-d.png'} alt="" /><span>{n}</span></button>))}</div>}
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
