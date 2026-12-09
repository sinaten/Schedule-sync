'use client';
import { markSwitch } from './sphereSwitch';
import { IssueSearchPanel } from './SphereSearch';
import { useEffect, useRef, useState } from 'react';
import ModelSlot from './ModelSlot';
import WeatherTab from './WeatherTab';
import { startPlanner } from './sphereRules';
import { SphereIssues, SphereAPs, SphereParcels, SphereMail, SphereInspect, SphereSoon, SphereLocation, SphereCallSheet, SphereHandyman } from './SphereLists';
const chatKey = () => { try { const m = location.pathname.match(/^\/j\/([^/]+)/); return 'sina-chat:' + (m ? m[1] : ''); } catch (e) { return 'sina-chat:'; } };   // each project keeps its own chat history

// The AI tab as a sphere of glass tiles (one tile per real part of the site) around a plasma orb.
// A green glass orb with a turning house (top-left) opens the 3D model in a window; the sphere then shrinks into the free corner at the bottom-right.
// Everything lives in this file + a few lines of CSS (globals.css, "ms-sphere"). Switch: the "Classic view" button inside the sphere, the "Sphere view" pill in the classic page, or ?sphere=0 / ?sphere=1 in the address.
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };
const PAL = ['#7cf0d8', '#a998ff', '#ffc46b', '#ff93b6', '#6fcbff'];
const IC = {
  pen: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="m14 6 4 4"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="m3 7 9 4 9-4M12 11v10"/>',
  clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9z"/><path d="m9 13 2 2 4-4"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 3 8 3 8H3s3-2 3-8"/><path d="M10 21h4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  qr: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM19 19h2M19 14h2"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>',
  wx: '<circle cx="9" cy="9" r="3.2"/><path d="M9 2.5v1.6M9 13.9v1.6M2.5 9h1.6M13.9 9h1.6M4.4 4.4l1.1 1.1M12.5 12.5l1.1 1.1M13.6 4.4l-1.1 1.1M5.5 12.5l-1.1 1.1"/><path d="M8 21a3.6 3.6 0 0 1 .6-7.1 5 5 0 0 1 9.6 1.1A3 3 0 0 1 17.5 21z"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  isrch: '<circle cx="10.5" cy="10.5" r="7"/><path d="M6.8 11.6 10.5 8l3.7 3.6V14H6.8z"/><path d="M8.9 11.8l1.3 1.3 2.3-2.7"/><path d="M15.8 15.8 21 21"/>',
  insp: '<path d="M12 2.5C8.5 2.5 6.5 5 6.5 7.8c0 2 1.1 3.2 2.3 4.4V14h6.4v-1.8c1.2-1.2 2.3-2.4 2.3-4.4C17.5 5 15.5 2.5 12 2.5z"/><path d="M9.6 16.8h4.8M10.4 19.2h3.2"/><circle cx="11.2" cy="7.4" r="2.6"/><path d="M10.1 7.5l.9.9 1.8-1.9M13.2 9.5l2.2 2.2"/>',
  icard: '<path d="M12 3c7.2 0 9 1.8 9 9s-1.8 9-9 9-9-1.8-9-9 1.8-9 9-9z"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  aplan: '<circle cx="12" cy="12" r="1"/><path d="M11.3 2.1A10 10 0 1 0 21.9 12.7"/><path d="M8.5 5A7 7 0 1 0 19 15.5"/><path d="m12 12 9-9"/><path d="M17 3h4v4"/>',
  ptrack: '<circle cx="5" cy="17" r="2"/><circle cx="15" cy="17" r="2"/><path d="M7 17h6"/><path d="M3 17V6a1 1 0 0 1 1-1h9v12"/><path d="M13 8h4l3 3v6h-3"/>',
  loc: '<circle cx="12" cy="11" r="3"/><path d="M17.7 16.7 12 22l-5.7-5.3a8 8 0 1 1 11.4 0z"/>',
  handy: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  call: '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/><path d="M21 21v-2a4 4 0 0 0-3-3.9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
};
// hidden from the sphere on purpose (nothing is deleted; remove a name here to bring its icon back): the Inspection bulb already shows the issue and its action plan together
const HIDDEN = ['icard', 'aplan'];
const tilesFor = (admin) => [
  { k: 'issue', n: 'New issue', i: 'pen' },
  { k: 'model', n: '3D model', i: 'box' },
  { k: 'issues', n: 'Inspection', i: 'insp', c: '#ffd57a' },
  { k: 'isearch', n: 'Issue search', i: 'isrch', c: '#bfe9ff' },
  { k: 'follow', n: 'Follow-up', i: 'bell' },
  { k: 'weather', n: 'Weather', i: 'wx', c: '#ffc46b' },
  { k: 'home', n: 'Jobs', i: 'grid' },
  { k: 'scan', n: 'Scan QR', i: 'qr' },
  { k: 'sina', n: 'Sina', i: 'msg' },
  { k: 'icard', n: 'Issue card', i: 'icard', c: '#ff8a80' },
  { k: 'email', n: 'Email', i: 'email', c: '#4aa3ff' },
  { k: 'aplan', n: 'Action plan', i: 'aplan', c: '#7be0b0' },
  { k: 'ptrack', n: 'Parcel tracking', i: 'ptrack', c: '#ffc46b' },
  { k: 'loc', n: 'Location', i: 'loc', c: '#7fe3ff' },
  { k: 'call', n: 'Call Sheet', i: 'call', c: '#d9a6ff' },
  { k: 'handy', n: 'Handyman', i: 'handy', c: '#ffb347' },
  ...(admin ? [{ k: 'admin', n: 'Admin', i: 'gear' }] : []),
].filter((t) => !HIDDEN.includes(t.k));
const DEFS = {
  model: { t: '3D model', s: 'Revit model' }, issue: { t: 'New issue', s: 'Report a problem' },
  weather: { t: 'Weather', s: 'Project forecast' }, issues: { t: 'Inspection', s: 'Cards and issues' }, isearch: { t: 'Issue search', s: 'All issues, with filters' }, follow: { t: 'Follow-up', s: 'Orders and parcels' },
  sina: { t: 'Sina AI', s: 'Talk to the AI' }, project: { t: 'Project', s: 'Project folder' }, icard: { t: 'Issue card', s: "Today's issues" }, email: { t: 'Email', s: 'Card emails' }, aplan: { t: 'Action plan', s: "Today's plans" }, ptrack: { t: 'Parcel tracking', s: 'Parcels' }, loc: { t: 'Location', s: 'Coming soon' }, call: { t: 'Call Sheet', s: 'Contacts' }, handy: { t: 'Handyman', s: 'Repair help' }, home: { t: 'Jobs', s: 'All jobs' }, scan: { t: 'Scan QR', s: 'Camera' }, admin: { t: 'Admin', s: 'Settings' },
};
// pages that are separate routes of the site are shown inside the window as a frame (same site, so allowed)
// the site pages shown in the windows are scaled to the window: smaller text and controls, content wraps instead of being cut; in the Project card the repeated top bar and round buttons are hidden
const FIT = { project: .78, home: .78, scan: .86, admin: .8 };
function fitFrame(fr, key) {
  try {
    const d = fr.contentDocument; if (!d || !d.head || d.getElementById('sp-fit')) return;
    const z = FIT[key] || .8, st = d.createElement('style'); st.id = 'sp-fit';
    st.textContent = 'html{zoom:' + z + '}body{overflow-x:hidden;overflow-wrap:anywhere}img,svg,video,canvas,table{max-width:100%}' + (key === 'project' ? '.deskbar,.ms-top,.ms-bot,.ms-spacer,.ms-tabs-wrap{display:none!important}body{padding-top:0!important;padding-bottom:0!important}' : '');
    d.head.appendChild(st);
    if (key === 'project' || key === 'home') {   // choosing a project inside the card moves the whole app into that project (model, issues, inspection, follow-up, weather, Sina and the name round the red orb all follow the address)
      d.addEventListener('click', (ev) => {
        const t = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null; if (!t) return;
        const m = (t.getAttribute('href') || '').match(/^\/j\/([^/?#]+)/); if (!m) return;
        ev.preventDefault(); ev.stopPropagation();
        try { sessionStorage.setItem('sp-switch', '1'); localStorage.setItem('ms-tab:' + decodeURIComponent(m[1]), 'ai'); } catch (e2) { /* ignore */ }
        markSwitch(m[1]);
        window.top.location.assign('/j/' + m[1]);
      }, true);
    }
  } catch (e) { /* ignore */ }
}
const FRAMES = { project: '/?embed=1', home: '/?embed=1', scan: '/scan?embed=1', admin: '/admin' };
// Sina's chat panel (it normally opens as a wide strip at the bottom) is moved into the window while the window is open, and put back when it goes back to the orbit
function SinaSlot({ active }) {
  const ref = useRef(null), nodeRef = useRef(null), homeRef = useRef(null);
  useEffect(() => {   // while the AI tab is shown the panel lives in the window; on the other tabs it goes back to its normal place (still open, chat intact)
    if (!active) return undefined;
    let dead = false, poll = 0, tries = 0;
    const grab = () => {
      if (dead) return;
      const n = document.querySelector('.sina-wrap');
      if (!n) { if (tries++ < 40) poll = setTimeout(grab, 60); return; }
      nodeRef.current = n; homeRef.current = { parent: n.parentNode, next: n.nextSibling }; if (ref.current) ref.current.appendChild(n);
    };
    let remembered = false; try { const c0 = JSON.parse(localStorage.getItem(chatKey()) || 'null'); remembered = !!(c0 && c0.open); } catch (e) { /* ignore */ }
    if (!remembered && !document.querySelector('.sina-wrap')) window.dispatchEvent(new Event('ss-guide'));
    grab();
    return () => {
      dead = true; clearTimeout(poll);
      const n = nodeRef.current, h = homeRef.current;
      if (n && h) { try { if (h.next && h.next.parentNode === h.parent) h.parent.insertBefore(n, h.next); else h.parent.appendChild(n); } catch (e) { /* ignore */ } }
      nodeRef.current = null;
    };
  }, [active]);
  useEffect(() => () => { if (document.querySelector('.sina-wrap')) window.dispatchEvent(new Event('ss-guide')); }, []);   // the window was closed with the cross: the chat closes with it
  return <div ref={ref} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden', background: '#fff' }} />;
}
// a part of the current page (not a copy) is moved into the window and put back when the window goes back to the orbit
function NodeSlot({ pick }) {
  const ref = useRef(null);
  useEffect(() => {
    const slot = ref.current, nodes = pick();
    if (!slot || !nodes.length) return undefined;
    const rec = nodes.map((n) => ({ n, parent: n.parentNode, next: n.nextSibling, style: n.getAttribute('style') }));
    nodes.forEach((n) => { slot.appendChild(n); ['display:block', 'position:static', 'visibility:visible', 'left:auto', 'top:auto', 'width:auto', 'height:auto', 'transform:none'].forEach((d) => { const [k, v] = d.split(':'); n.style.setProperty(k, v, 'important'); }); });
    const t = setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
    return () => {
      clearTimeout(t);
      rec.forEach(({ n, parent, next, style }) => {
        if (style == null) n.removeAttribute('style'); else n.setAttribute('style', style);
        try { if (next && next.parentNode === parent) parent.insertBefore(n, next); else parent.appendChild(n); } catch (e) { /* ignore */ }
      });
    };
  }, []);
  return <div ref={ref} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'auto', background: '#fff', color: '#14284a' }} />;
}
// the house of the green orb: 10 points, 9 faces
const V = [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 1.1, -1], [1, 1.1, -1], [1, 1.1, 1], [-1, 1.1, 1], [-1, 1.9, 0], [1, 1.9, 0]];
const F = [[0, 1, 2, 3, .3], [0, 1, 5, 4, .62], [1, 2, 6, 5, .5], [2, 3, 7, 6, .62], [3, 0, 4, 7, .5], [4, 5, 9, 8, .9], [7, 6, 9, 8, .78], [4, 7, 8, -1, .55], [5, 6, 9, -1, .55]];
function drawHouse(cv, t) {
  const c = cv.getContext('2d'), w = cv.width, C = w / 2, r = w * .46, lw = w / 120;
  c.clearRect(0, 0, w, w);
  let g = c.createRadialGradient(C - r * .35, C - r * .4, r * .05, C, C, r); g.addColorStop(0, 'rgba(150,255,205,.42)'); g.addColorStop(.55, 'rgba(35,185,115,.30)'); g.addColorStop(1, 'rgba(6,90,60,.62)');
  c.fillStyle = g; c.beginPath(); c.arc(C, C, r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(C, C, r, 0, 7); c.clip();
  const a = t * .5, sa = Math.sin(a), ca = Math.cos(a), st = Math.sin(.35), ct = Math.cos(.35), sc = r * .36;
  const Q = V.map((v) => { const x = v[0], y = v[1] - .95, z = v[2], x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y1 = y * ct - z1 * st, z2 = y * st + z1 * ct; return { x: C + x1 * sc, y: C - y1 * sc + r * .04, z: z2 }; });
  F.map((f) => { const idx = f.slice(0, 4).filter((j) => j >= 0); return { idx, k: f[4], z: idx.reduce((s, j) => s + Q[j].z, 0) / idx.length }; }).sort((p, q) => q.z - p.z).forEach((f) => {
    c.beginPath(); f.idx.forEach((j, n) => { if (n) c.lineTo(Q[j].x, Q[j].y); else c.moveTo(Q[j].x, Q[j].y); }); c.closePath();
    const l = Math.round(120 + f.k * 120); c.fillStyle = 'rgba(' + Math.round(l * .35) + ',' + l + ',' + Math.round(l * .6) + ',.78)'; c.fill(); c.strokeStyle = 'rgba(210,255,230,.55)'; c.lineWidth = lw * .8; c.stroke();
  });
  g = c.createRadialGradient(C - r * .45, C - r * .5, r * .35, C + r * .15, C + r * .2, r * 1.15); g.addColorStop(0, 'rgba(0,30,20,0)'); g.addColorStop(.6, 'rgba(0,25,18,.22)'); g.addColorStop(1, 'rgba(0,15,10,.7)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  g = c.createRadialGradient(C + r * .1, C + r * 1.02, 0, C + r * .1, C + r * 1.02, r * .7); g.addColorStop(0, 'rgba(140,255,200,.5)'); g.addColorStop(1, 'rgba(140,255,200,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  c.save(); c.translate(C - r * .42, C - r * .5); c.rotate(-.7); g = c.createLinearGradient(0, -r * .1, 0, r * .12); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,.08)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * .42, r * .12, 0, 0, 7); c.fill(); c.restore();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(C - r * .2, C - r * .7, r * .05, 0, 7); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = lw; c.beginPath(); c.arc(C, C, r * .93, 3.5, 5.0); c.stroke();
  c.strokeStyle = 'rgba(120,255,190,.55)'; c.lineWidth = lw * .8; c.beginPath(); c.arc(C, C, r * .93, .25, 1.3); c.stroke();
  c.strokeStyle = 'rgba(170,255,215,.75)'; c.lineWidth = lw * 1.3; c.beginPath(); c.arc(C, C, r, 0, 7); c.stroke();
}
// the folder of the red orb (top-right): a thin solid folder with rounded corners, turning on the spot
const FS = [[-1.5, 0], [1.5, 0], [1.5, 2.1], [-.15, 2.1], [-.4, 2.45], [-1.5, 2.45]];
const FP = []; FS.forEach((p, i) => { const a = FS[(i + FS.length - 1) % FS.length], b = FS[(i + 1) % FS.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ta = Math.min(.5, .24 / la), tb = Math.min(.5, .24 / lb); const A = [p[0] + (a[0] - p[0]) * ta, p[1] + (a[1] - p[1]) * ta], B = [p[0] + (b[0] - p[0]) * tb, p[1] + (b[1] - p[1]) * tb]; for (let q = 0; q <= 6; q++) { const u = q / 6, m = 1 - u; FP.push([m * m * A[0] + 2 * m * u * p[0] + u * u * B[0], m * m * A[1] + 2 * m * u * p[1] + u * u * B[1]]); } });
const FV = []; FP.forEach((p) => FV.push([p[0], p[1], -.2])); FP.forEach((p) => FV.push([p[0], p[1], .2]));
const FN = FP.length, FF = [{ i: [...Array(FN).keys()], k: .3, e: 1 }, { i: [...Array(FN).keys()].map((j) => j + FN), k: 1, e: 1 }];
for (let j = 0; j < FN; j++) { const k = (j + 1) % FN, dx = FP[k][0] - FP[j][0], dy = FP[k][1] - FP[j][1], L = Math.hypot(dx, dy) || 1; FF.push({ i: [j, k, k + FN, j + FN], k: .45 + .4 * Math.abs(dy / L) + .1 * Math.abs(dx / L), e: 0 }); }
function drawFolder(cv, t) {
  const c = cv.getContext('2d'), w = cv.width, C = w / 2, r = w * .46, lw = w / 120;
  c.clearRect(0, 0, w, w);
  let g = c.createRadialGradient(C - r * .35, C - r * .4, r * .05, C, C, r); g.addColorStop(0, 'rgba(255,190,185,.30)'); g.addColorStop(.55, 'rgba(235,80,80,.18)'); g.addColorStop(1, 'rgba(170,30,35,.38)');
  c.fillStyle = g; c.beginPath(); c.arc(C, C, r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(C, C, r, 0, 7); c.clip();
  const a = t * .5, sa = Math.sin(a), ca = Math.cos(a), st = Math.sin(.35), ct = Math.cos(.35), sc = r * .3;
  const Q = FV.map((v) => { const x = v[0], y = v[1] - 1.22, z = v[2], x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y1 = y * ct - z1 * st, z2 = y * st + z1 * ct; return { x: C + x1 * sc, y: C - y1 * sc + r * .04, z: z2 }; });
  FF.map((f) => ({ f, z: f.i.reduce((s, j) => s + Q[j].z, 0) / f.i.length })).sort((p, q) => q.z - p.z).forEach((o) => {
    const f = o.f; c.beginPath(); f.i.forEach((j, m) => { if (m) c.lineTo(Q[j].x, Q[j].y); else c.moveTo(Q[j].x, Q[j].y); }); c.closePath();
    const l = Math.round(110 + f.k * 130), col = 'rgb(' + l + ',' + Math.round(l * .2) + ',' + Math.round(l * .24) + ')'; c.fillStyle = col; c.fill(); c.lineJoin = 'round'; c.lineWidth = f.e ? lw * .8 : lw * .5; c.strokeStyle = f.e ? 'rgba(255,200,195,.7)' : col; c.stroke();
  });
  g = c.createRadialGradient(C - r * .45, C - r * .5, r * .4, C + r * .15, C + r * .2, r * 1.15); g.addColorStop(0, 'rgba(30,0,0,0)'); g.addColorStop(.65, 'rgba(25,0,0,.06)'); g.addColorStop(1, 'rgba(15,0,0,.3)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  g = c.createRadialGradient(C + r * .1, C + r * 1.02, 0, C + r * .1, C + r * 1.02, r * .7); g.addColorStop(0, 'rgba(255,170,160,.5)'); g.addColorStop(1, 'rgba(255,170,160,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  c.save(); c.translate(C - r * .42, C - r * .5); c.rotate(-.7); g = c.createLinearGradient(0, -r * .1, 0, r * .12); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,.08)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * .42, r * .12, 0, 0, 7); c.fill(); c.restore();
  c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(C - r * .2, C - r * .7, r * .05, 0, 7); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = lw; c.beginPath(); c.arc(C, C, r * .93, 3.5, 5.0); c.stroke();
  c.strokeStyle = 'rgba(255,150,140,.55)'; c.lineWidth = lw * .8; c.beginPath(); c.arc(C, C, r * .93, .25, 1.3); c.stroke();
  c.strokeStyle = 'rgba(255,190,180,.8)'; c.lineWidth = lw * 1.3; c.beginPath(); c.arc(C, C, r, 0, 7); c.stroke();
}
const rgba = (v, a) => 'rgba(' + v.map(Math.round).join(',') + ',' + a + ')';
const lerp = (x, y, k) => x + (y - x) * k;
const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const OP = [{ a: [140, 110, 255], b: [70, 170, 255], h: [230, 220, 255], size: 1, en: .35 }, { a: [175, 205, 255], b: [225, 240, 255], h: [255, 255, 255], size: 1.45, en: 1 }, { a: [255, 130, 35], b: [255, 185, 85], h: [255, 232, 170], size: .62, en: .55 }];   // calm blue, speaking (bigger, whiter), listening (smaller, orange)

function Stage({ job, admin, onClassic, active }) {
  const tiles = useRef(tilesFor(admin)).current;
  const root = useRef(null), wrap = useRef(null), sph = useRef(null), orbC = useRef(null), houseC = useRef(null), projC = useRef(null);
  const tileEls = useRef([]);
  const starC = useRef(null);
  const activeRef = useRef(active); activeRef.current = active;   // the stage stays mounted on the other tabs (hidden) so the orbit, the open window and Sina's chat are kept
  const [geo, setGeo] = useState(null);          // { l, t, w, h } of the stage, R, S
  const [wins, setWins] = useState([]);          // windows that exist: they turn around the sphere as glass cards
  const [open, setOpen] = useState(null);         // the window that is open in front of the viewer
  const [body, setBody] = useState(false);        // real content is mounted only after the flight
  const [inspAll, setInspAll] = useState(false);
  useEffect(() => { if (open !== 'issues') setInspAll(false); }, [open]);
  const [sinaLive, setSinaLive] = useState(false);   // Sina's chat stays alive (voice too) while its window is only a card in the orbit
  const showBody = body && active;
  const winOpen = open === 'model', issueOpen = open === 'issue';
  const ovRef = useRef(null), cardEls = useRef({}), fly = useRef({ busy: false, pending: null, fresh: false });
  const bornRef = useRef({}), geoRef = useRef(null), winsRef = useRef([]), openRef = useRef(null), orbitRef = useRef(null);
  const [status, setStatus] = useState('Tap an icon, or press Sina');
  const st = useRef({ rx: -.18, ry: 0, vel: 0, anim: null, dragging: false, moved: false, px: 0, py: 0, busy: false, mode: 0, speakUntil: 0, last: 0, R: 160, S: 60, still: false, orot: 0, ov: 0 });

  // the stage fills the space between the tabs and the bottom buttons
  useEffect(() => {
    if (!active) return undefined;
    const phone = () => window.matchMedia('(pointer:coarse) and (max-width:1024px)').matches;
    const measure = () => {
      const tw = document.querySelector('.ms-tabs-wrap'), bot = document.querySelector('.ms-bot');
      const top = Math.round((tw ? tw.getBoundingClientRect().bottom : 120) + 4);
      const ph = phone();
      const land = !ph && window.innerWidth > window.innerHeight * 1.15;   // landscape tablet / laptop: the five buttons move under the sphere (right column)
      const left = ph ? 0 : land ? 8 : 112, right = ph || land ? 0 : 8;
      const bottom = (ph || land) && bot ? Math.round(bot.getBoundingClientRect().top - 6) : window.innerHeight - 12;
      const w = Math.max(200, window.innerWidth - left - right), h = Math.max(240, bottom - top);
      const R = Math.min(w * .4, h * .36, 300), S = Math.round(Math.max(46, Math.min(88, R * .36)));
      st.current.R = R; st.current.S = S;
      document.documentElement.style.setProperty('--sp-left', left + 'px'); document.documentElement.style.setProperty('--sp-top', top + 'px'); document.documentElement.style.setProperty('--sp-bot', Math.max(0, window.innerHeight - bottom) + 'px');
      setGeo({ l: left, t: top, w, h, R, S });
    };
    measure();
    const t = setTimeout(measure, 300);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); document.documentElement.style.removeProperty('--sp-left'); document.documentElement.style.removeProperty('--sp-top'); document.documentElement.style.removeProperty('--sp-bot'); };
  }, [active]);

  // where the tiles sit on the sphere (Fibonacci, latitude about +-60 degrees)
  const place = useRef([]);
  useEffect(() => {
    const N = tiles.length, ga = Math.PI * (3 - Math.sqrt(5));
    place.current = tiles.map((_, i) => { const y = 0.86 - (N > 1 ? i / (N - 1) : 0) * 1.72; return { lat: Math.asin(y), lon: i * ga }; });
  }, [tiles]);

  const speak = (ms) => { st.current.speakUntil = performance.now() + ms; };
  const focusOn = (i, cb) => {
    const s = st.current, p = place.current[i], T = Math.PI * 2;
    let d = (-p.lon) - s.ry; d = ((d + Math.PI) % T + T) % T - Math.PI;
    s.vel = 0; s.anim = { t0: performance.now(), d: 1000, rx0: s.rx, ry0: s.ry, rx1: -p.lat, ry1: s.ry + d, cb };
  };
  const act = (k) => {
    if (DEFS[k]) summon(k);
    else if (k === 'sina') window.dispatchEvent(new Event('ss-guide'));
  };
  const tap = (i) => {
    const s = st.current;
    if (s.moved || s.busy || open) return;
    s.busy = true; speak(1300); setStatus('Opening ' + tiles[i].n + '…');
    tileEls.current[i] && tileEls.current[i].classList.add('sp-pick');
    focusOn(i, () => setTimeout(() => { act(tiles[i].k); s.busy = false; if (tileEls.current[i]) tileEls.current[i].classList.remove('sp-pick'); }, 150));
  };

  // windows: glass cards turning around the sphere; one tap makes a card fly to the front and become solid
  const EASE = 'cubic-bezier(.65,0,.2,1)', DUR = 750;
  const tr = () => ['left', 'top', 'width', 'height', 'transform', 'opacity'].map((p) => p + ' ' + DUR + 'ms ' + EASE).join(',');
  const target = () => { const g = geoRef.current; return { l: Math.round(g.w * .045), t: 12, w: Math.round(g.w * .91), h: Math.max(160, g.h - 60) }; };
  const rectOf = (el) => { const f = root.current.getBoundingClientRect(), r = el.getBoundingClientRect(); return { l: r.left - f.left, t: r.top - f.top, w: r.width, h: r.height }; };
  const box = (ov, b, ry, op) => { ov.style.left = b.l + 'px'; ov.style.top = b.t + 'px'; ov.style.width = b.w + 'px'; ov.style.height = b.h + 'px'; ov.style.transform = 'rotateY(' + ry + 'deg)'; ov.style.opacity = op; };
  const openWin = (key) => {   // opens the window in front of the viewer (from its card, or from the sphere when it is not in the orbit yet)
    const f = fly.current; if (f.busy || open || !activeRef.current) return;
    f.busy = true; f.fresh = !winsRef.current.includes(key); f.pending = key; clearedRef.current[key] = counts[key] || 0; bump((n) => n + 1);
    if (f.fresh) bornRef.current[key] = performance.now() - 5000;
    setWins((w) => (w.includes(key) ? w : [...w, key])); setBody(false); setOpen(key); speak(900); setStatus(DEFS[key].t);
  };
  const openWinRef = useRef(null); openWinRef.current = openWin;
  if (typeof window !== 'undefined') window.__ssSph = { open, body: !!body };   // read by Sina's step guard
  // step one: a tile, the house orb or a suggestion only sends a glass card into the orbit; step two (tap the card) opens it
  const summon = (key) => {
    const f = fly.current; if (f.busy || open || !activeRef.current) return;
    if (winsRef.current.includes(key)) { openWin(key); return; }
    bornRef.current[key] = performance.now(); setWins((w) => [...w, key]); speak(700); setStatus(DEFS[key].t + ' joined the orbit. Tap it to open');
  };
  const summonRef = useRef(null); summonRef.current = summon;
  const dtRef = useRef(null); dtRef.current = () => { if (!activeRef.current) return; if (!winsRef.current.includes('sina')) { bornRef.current.sina = performance.now(); setWins((w) => (w.includes('sina') ? w : [...w, 'sina'])); } setSinaLive(true); };
  useEffect(() => {   // the SINA and QR round buttons at the bottom: in the sphere view they send Sina / the scanner into the orbit instead of opening the wide panel
    const h = (e) => { const t = e.target && e.target.closest ? e.target : null, b = t && t.closest('.ms-qr.ms-sina, a.ms-sm[href="/scan"]'); if (!b || !document.body.classList.contains('ms-sphere')) return; e.stopPropagation(); e.preventDefault(); if (!b.classList.contains('ms-sina')) { if (summonRef.current) summonRef.current('scan'); return; }
      // Sina button: one tap sends/opens the card as before (after a short wait); two quick taps only switch the voice on or off and keep the card turning round the sphere, the chat stays closed
      if (window.__ssSinaT) { clearTimeout(window.__ssSinaT); window.__ssSinaT = 0; if (dtRef.current) dtRef.current(); try { window.dispatchEvent(new Event('ss-sina-voice')); } catch (x) { /* ignore */ } }
      else window.__ssSinaT = setTimeout(() => { window.__ssSinaT = 0; if (summonRef.current) summonRef.current('sina'); }, 350); };
    document.addEventListener('click', h, true); return () => document.removeEventListener('click', h, true);
  }, []);
  useEffect(() => { if (open === 'sina' && body) setSinaLive(true); }, [open, body]);
  useEffect(() => { if (active && document.querySelector('.sina-wrap') && !winsRef.current.includes('sina')) { bornRef.current.sina = performance.now(); setWins((w) => (w.includes('sina') ? w : [...w, 'sina'])); setSinaLive(true); } }, [active]);   // Sina's chat was left open on another tab: it joins the orbit with its chat intact
  useEffect(() => { if (!wins.includes('sina')) setSinaLive(false); }, [wins]);
  const [counts, setCounts] = useState({}), clearedRef = useRef({}), [, bump] = useState(0);   // new updates per card, like the bell: Inspection = new card emails of this project, Follow-up = new parcels, Sina = inspector notes
  useEffect(() => {
    if (!active) return undefined;
    let dead = false;
    const load = () => fetch('/api/mail-poll', { cache: 'no-store' }).catch(() => null).then(() => fetch('/api/mail-alerts', { cache: 'no-store' })).then((r) => (r.ok ? r.json() : null)).then((j) => { if (dead || !j) return; setCounts((c) => ({ ...c, issues: (j.items || []).filter((it) => it.job === job).length, email: (j.items || []).filter((it) => it.job === job).length, follow: j.parcels || 0, sina: j.inspector || 0 })); }).catch(() => {});
    load(); const t = setInterval(() => { if (!document.hidden) load(); }, 60000);
    window.addEventListener('ss-mail-read', load);
    return () => { dead = true; clearInterval(t); window.removeEventListener('ss-mail-read', load); };
  }, [active, job]);
  const alertTot = useRef({}), prevBadges = useRef(null);
  useEffect(() => {   // a card's number went up: Sina says one short sentence
    if (!Object.keys(counts).length) return;   // not loaded yet: what was already waiting is not news
    const now = {}; for (const k of Object.keys(DEFS)) now[k] = badge(k);
    const was = prevBadges.current; prevBadges.current = now;
    if (!was) return;
    const up = Object.keys(now).find((k) => now[k] > (was[k] || 0));
    if (up) { try { window.dispatchEvent(new CustomEvent('ss-sina-news', { detail: { key: up === 'issues' ? 'email' : up === 'follow' ? 'ptrack' : up } })); } catch (e) { /* ignore */ } }
  }, [counts]);
  useEffect(() => {   // the planner agent: when a rule fires, its card joins the orbit with a lit bell. It is never opened for the person.
    if (!active || !job) return undefined;
    return startPlanner(job, (key, n, count) => {
      if (!DEFS[key]) return;
      if (count) { alertTot.current[key] = (alertTot.current[key] || 0) + n; setCounts((c) => ({ ...c, [key]: alertTot.current[key] })); }
      if (!winsRef.current.includes(key) && !openRef.current && !fly.current.busy) { bornRef.current[key] = performance.now(); setWins((w) => (w.includes(key) ? w : [...w, key])); }
    });
  }, [active, job]);
  const badge = (k) => Math.max(0, (counts[k] || 0) - (clearedRef.current[k] || 0));
  const [alertOn, setAlertOn] = useState(false), prevSum = useRef(null), acRef = useRef(null);
  const sumNow = Object.keys(DEFS).reduce((a, k) => a + badge(k), 0);
  useEffect(() => {   // any new update: a soft two-note sound; while a card is open a blue light glows from behind it and slowly breathes until the card is made small
    if (!active) return;
    if (prevSum.current !== null && sumNow > prevSum.current) {
      try { const ac = acRef.current || (acRef.current = new (window.AudioContext || window.webkitAudioContext)()); const t = ac.currentTime; [660, 880].forEach((f, n) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + n * 0.14); g.gain.linearRampToValueAtTime(0.1, t + n * 0.14 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + n * 0.14 + 0.35); o.connect(g); g.connect(ac.destination); o.start(t + n * 0.14); o.stop(t + n * 0.14 + 0.4); }); } catch (e) { /* sound is optional */ }
      setAlertOn(true);
    }
    prevSum.current = sumNow;
  }, [sumNow, active]);
  useEffect(() => { if (!open) setAlertOn(false); }, [open]);
  const [ready, setReady] = useState(false), pendOpen = useRef(null);
  useEffect(() => {   // after a page refresh the orbit cards (and the open window) come back as they were; Sina's chat text is kept by its own panel
    try {
      const v = JSON.parse(sessionStorage.getItem('ss-sphere-state:' + job) || 'null');
      if (v && Array.isArray(v.wins)) {
        const ks = v.wins.filter((k) => DEFS[k]); let chatOpen = false;
        try { const c = JSON.parse(localStorage.getItem(chatKey()) || 'null'); chatOpen = !!(c && c.open); } catch (e) { /* ignore */ }
        const keep = ks.filter((k) => (k !== 'sina' || chatOpen) && !HIDDEN.includes(k));
        keep.forEach((k) => { bornRef.current[k] = performance.now() - 5000; });
        if (keep.length) { setWins(keep); if (keep.includes('sina')) setSinaLive(true); if (v.open && keep.includes(v.open)) pendOpen.current = v.open; }
      }
    } catch (e) { /* ignore */ }
    setReady(true);
  }, []);
  useEffect(() => { if (!ready) return; try { sessionStorage.setItem('ss-sphere-state:' + job, JSON.stringify({ wins, open })); } catch (e) { /* ignore */ } }, [ready, wins, open]);
  useEffect(() => { const k = pendOpen.current; if (!k || !geo || !active || open) return undefined; pendOpen.current = null; const t = setTimeout(() => openWin(k), 400); return () => clearTimeout(t); }, [geo, active, ready]);
  useEffect(() => {   // in the sphere view Sina's wide bottom panel must never stay open on its own (it remembers being open): only its orbit window may show it
    const t = setInterval(() => {
      if (!activeRef.current) return;
      const n = document.querySelector('.sina-wrap');
      if (n && !n.closest('.sp-ovb') && openRef.current !== 'sina' && !fly.current.busy && !document.body.classList.contains('ss-guide-live')) window.dispatchEvent(new Event('ss-guide'));
    }, 500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {   // an explicit command (from Sina / the AI) may open a window right away: window.dispatchEvent(new CustomEvent('ss-sphere-open', { detail: { key: 'model', direct: true } }))
    const h = (e) => { const d = e.detail || {}; if (!DEFS[d.key]) return; if (d.replace !== false && openRef.current && openRef.current !== d.key) { minimize(false); setTimeout(() => { if (openWinRef.current) openWinRef.current(d.key); }, DUR + 150); return; } if (d.direct) openWin(d.key); else summon(d.key); };   // a second window never covers the first: the open window goes back to the orbit (a small card turning around the sphere) first, then the asked window opens
    window.addEventListener('ss-sphere-open', h); return () => window.removeEventListener('ss-sphere-open', h);
  });
  const minimize = (remove) => {
    const f = fly.current, ov = ovRef.current; if (!open || f.busy || !ov || !activeRef.current) return;
    f.busy = true; const key = open, el = cardEls.current[key]; setBody(false);
    ov.classList.remove('sp-solid');
    if (remove || !el) { ov.style.transition = 'transform ' + DUR * .8 + 'ms ' + EASE + ',opacity ' + DUR * .8 + 'ms'; ov.style.transform = 'scale(.2)'; ov.style.opacity = 0; }
    else { box(ov, rectOf(el), 35, 1); }
    setTimeout(() => { ov.style.display = 'none'; if (el) el.style.visibility = 'visible'; setOpen(null); if (remove) setWins((w) => w.filter((x) => x !== key)); setStatus('Tap an icon, or press Sina'); f.busy = false; }, DUR);
  };
  const closeWin = () => minimize(false), closeIssue = () => minimize(false);
  useEffect(() => {
    const f = fly.current, ov = ovRef.current;
    if (!open || f.pending !== open || !ov) return undefined;
    f.pending = null;
    const g = geoRef.current, to = target(), el = cardEls.current[open];
    let from;
    if (el && !f.fresh) from = rectOf(el);
    else { const w = to.w * .16, h = to.h * .16; from = { l: g.w / 2 - w / 2, t: g.h / 2 - h / 2, w, h }; }
    ov.style.transition = 'none'; ov.classList.remove('sp-solid'); ov.style.display = 'block';
    box(ov, from, 35, f.fresh ? 0 : 1); if (el) el.style.visibility = 'hidden';
    void ov.offsetWidth;
    ov.style.transition = tr(); ov.classList.add('sp-solid'); box(ov, to, 0, 1);
    const t = setTimeout(() => { f.busy = false; setBody(true); }, DUR + 30);
    return () => clearTimeout(t);
  }, [open]);
  useEffect(() => {
    const on = open === 'issue' && body && active, el = document.documentElement.style;
    document.body.classList.toggle('ms-sp-issue', on);
    if (on) { const g = geoRef.current, to = target(); el.setProperty('--sp-ol', (g.l + to.l) + 'px'); el.setProperty('--sp-ow', to.w + 'px'); el.setProperty('--sp-ot', (g.t + to.t + 34) + 'px'); el.setProperty('--sp-ob', (window.innerHeight - (g.t + to.t + to.h)) + 'px'); }
    return () => { document.body.classList.remove('ms-sp-issue'); ['--sp-ol', '--sp-ow', '--sp-ot', '--sp-ob'].forEach((k) => el.removeProperty(k)); };
  }, [open, body, active]);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') minimize(false); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });

  // animation loop: sphere, tiles, plasma orb, house
  useEffect(() => {
    if (!geo) return undefined;
    const s = st.current;
    s.still = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    const orb = orbC.current, oc = orb.getContext('2d');
    const blobs = [...Array(7)].map((_, i) => ({ p: Math.random() * 6, s: .4 + Math.random() * .7, r: .35 + Math.random() * .35, o: i / 7 * 6.28 }));
    const strands = [...Array(9)].map((_, i) => ({ a: i / 9 * 6.28, s: .3 + Math.random() * .5, p: Math.random() * 6 }));
    const cur = JSON.parse(JSON.stringify(OP[0]));
    const stars = [];
    let raf = 0, dead = false;
    const frame = (t) => {
      if (dead) return;
      if (!activeRef.current) { raf = requestAnimationFrame(frame); return; }
      const R = s.R, sec = t / 1000, dt = Math.min(50, t - (s.last || t)); s.last = t;
      if (s.anim) { const p = Math.min(1, (t - s.anim.t0) / s.anim.d), e = ease(p); s.rx = s.anim.rx0 + (s.anim.rx1 - s.anim.rx0) * e; s.ry = s.anim.ry0 + (s.anim.ry1 - s.anim.ry0) * e; if (p >= 1) { const cb = s.anim.cb; s.anim = null; s.rel = t; if (cb) cb(); } }
      else if (!s.dragging && !s.still) { s.ry += s.vel; s.vel *= 0.94; if (t - (s.rel || 0) > 3000) { s.ry += 0.00017 * dt; const tg = -.18 + 6.2832 * Math.round((s.rx + .18) / 6.2832); s.rx += (tg - s.rx) * 0.03; } }   // 3 s after the finger leaves, the sphere eases back to the slow demo turn   // the tilt stays where the finger left it, so icons at the bottom or top can be reached
      // orb: speaking (bigger, pulsing) for a moment after a tap, otherwise calm
      const live = document.body.classList.contains('ss-guide-live'), sn = document.body.dataset.sina, mode = (live && sn === 'speak') || t < s.speakUntil ? 1 : live ? 2 : 0, T = OP[mode];   // voice on + Sina talking: big and white; voice on + quiet: small and orange; voice off: standard
      ['a', 'b', 'h'].forEach((n) => { cur[n] = cur[n].map((v, i) => lerp(v, T[n][i], .06)); }); cur.en = lerp(cur.en, T.en, .06);
      let tg = T.size; if (mode === 1) tg += .14 * Math.abs(Math.sin(sec * 6.1) * Math.cos(sec * 2.3 + .7)); else if (mode === 2) tg += .04 * Math.sin(sec * 3);
      cur.size = lerp(cur.size, tg, .12);
      if (sph.current) sph.current.style.transform = 'translateZ(' + (-R) + 'px) rotateX(' + s.rx + 'rad) rotateY(' + s.ry + 'rad)';
      const sx = Math.sin(s.rx), cx = Math.cos(s.rx), sy = Math.sin(s.ry), cy = Math.cos(s.ry), push = R * (1 + (cur.size - 1) * 0.4);
      place.current.forEach((p, i) => {
        const el = tileEls.current[i]; if (!el) return;
        el.style.transform = 'rotateY(' + p.lon + 'rad) rotateX(' + p.lat + 'rad) translateZ(' + push + 'px) scale(' + (1 + (cur.size - 1) * .4).toFixed(3) + ')';
        const cl = Math.cos(p.lat), x = cl * Math.sin(p.lon), y = -Math.sin(p.lat), z = cl * Math.cos(p.lon), z2 = y * sx + (-x * sy + z * cy) * cx, k = (z2 + 1) / 2;
        el.style.opacity = (0.07 + 0.93 * Math.pow(k, 1.7)).toFixed(3); el.style.pointerEvents = z2 > 0.25 ? 'auto' : 'none';
      });
      // plasma orb (always faces the screen)
      const W = orb.width, C = W / 2, k = W / (2 * R), rad = R * 0.5 * k * cur.size, spd = .4 + cur.en * 1.6;
      oc.clearRect(0, 0, W, W);
      const go = Math.min(C, rad * 2.6); let g = oc.createRadialGradient(C, C, Math.min(rad * .5, go * .9), C, C, go); g.addColorStop(0, rgba(cur.a, .32 * (.6 + cur.en * .5))); g.addColorStop(1, rgba(cur.a, 0)); oc.fillStyle = g; oc.beginPath(); oc.arc(C, C, go, 0, 7); oc.fill();
      oc.save(); oc.beginPath(); oc.arc(C, C, rad, 0, 7); oc.clip();
      g = oc.createRadialGradient(C, C, 0, C, C, rad); g.addColorStop(0, rgba(cur.a, .12)); g.addColorStop(1, rgba(cur.b, .22)); oc.fillStyle = g; oc.fillRect(C - rad, C - rad, rad * 2, rad * 2);
      oc.globalCompositeOperation = 'lighter';
      blobs.forEach((b, i) => { const a = b.o + sec * b.s * spd * .6, d = rad * b.r * (.7 + .3 * Math.sin(sec * b.s * spd + b.p)), x = C + Math.cos(a) * d, y = C + Math.sin(a * 1.3 + b.p) * d * .8, br = rad * (.45 + .2 * Math.sin(sec * b.s + i)); const gg = oc.createRadialGradient(x, y, 0, x, y, br); gg.addColorStop(0, rgba(i % 2 ? cur.a : cur.b, .32)); gg.addColorStop(1, rgba(cur.b, 0)); oc.fillStyle = gg; oc.beginPath(); oc.arc(x, y, br, 0, 7); oc.fill(); });
      oc.lineCap = 'round';
      strands.forEach((q) => { const a = q.a + Math.sin(sec * q.s * spd + q.p) * .9 + sec * .15 * spd; oc.beginPath(); oc.moveTo(C, C); for (let j = 1; j <= 12; j++) { const f = j / 12, w = Math.sin(f * 7 + sec * 3 * spd + q.p) * rad * .09 * f; oc.lineTo(C + Math.cos(a) * rad * f + Math.cos(a + 1.57) * w, C + Math.sin(a) * rad * f + Math.sin(a + 1.57) * w); } oc.strokeStyle = rgba(cur.h, .12 + cur.en * .18); oc.lineWidth = 1.4 * k; oc.stroke(); });
      g = oc.createRadialGradient(C, C, 0, C, C, rad * .38); g.addColorStop(0, rgba(cur.h, .9)); g.addColorStop(.5, rgba(cur.b, .35)); g.addColorStop(1, rgba(cur.b, 0)); oc.fillStyle = g; oc.beginPath(); oc.arc(C, C, rad * .38, 0, 7); oc.fill();
      g = oc.createRadialGradient(C, C, rad * .72, C, C, rad); g.addColorStop(0, rgba(cur.b, 0)); g.addColorStop(1, rgba(cur.h, .55)); oc.fillStyle = g; oc.fillRect(C - rad, C - rad, rad * 2, rad * 2);
      oc.restore(); oc.globalCompositeOperation = 'source-over'; oc.strokeStyle = rgba(cur.h, .35); oc.lineWidth = k; oc.beginPath(); oc.arc(C, C, rad, 0, 7); oc.stroke();
      orb.style.transform = 'rotateY(' + (-s.ry) + 'rad) rotateX(' + (-s.rx) + 'rad)';
      if (houseC.current) drawHouse(houseC.current, sec);
      if (projC.current) drawFolder(projC.current, sec);
      const sc2 = starC.current;
      if (sc2) { if (!stars.length) for (let q = 0; q < 70; q++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + .4, p: Math.random() * 6, sp: .4 + Math.random() * 1.2 }); const sw = sc2.clientWidth * 2, sh = sc2.clientHeight * 2; if (sc2.width !== sw) { sc2.width = sw; sc2.height = sh; } const sx2 = sc2.getContext('2d'); sx2.clearRect(0, 0, sw, sh); stars.forEach((q) => { sx2.fillStyle = 'rgba(220,230,255,' + (.2 + .5 * Math.abs(Math.sin(sec * q.sp + q.p))).toFixed(2) + ')'; sx2.beginPath(); sx2.arc(q.x * sw, q.y * sh, q.r, 0, 7); sx2.fill(); }); }
      if (openRef.current) s.zt = 1;
      if (s.z == null) { s.z = 1; s.zt = 1; }
      s.z += (s.zt - s.z) * Math.min(1, dt * .012); if (Math.abs(s.zt - s.z) < .002) s.z = s.zt;
      if (wrap.current) wrap.current.style.scale = s.z > 1.001 ? s.z.toFixed(3) : '1';
      const vis = Math.max(0, 1 - (s.z - 1) * 6), ob2 = orbitRef.current, ws = winsRef.current;
      if (ob2 && ws.length) {
        if (!openRef.current && !s.still && s.z < 1.02) { s.orot += .0022 * dt + s.ov; s.ov *= .94; if (Math.abs(s.ov) < .04) s.ov = 0; }
        ws.forEach((key, i) => {
          const el = cardEls.current[key]; if (!el) return;
          const a = s.orot + i * 360 / ws.length, z = Math.cos(a * Math.PI / 180), kk = (z + 1) / 2, b0 = Math.min(1, (performance.now() - (bornRef.current[key] || 0)) / 800), en = 1 - Math.pow(1 - b0, 3);
          el.style.width = Math.round(ob2.cw * (.72 + .28 * kk)) + 'px'; el.style.height = Math.round(ob2.ch * (.72 + .28 * kk)) + 'px';
          el.style.transform = 'translate(-50%,-50%) rotateY(' + a + 'deg) translateZ(' + (ob2.Ro * en * (1 + (s.z - 1) * 1.5)) + 'px) rotateY(' + (-a) + 'deg) rotateX(-8deg) scale(' + (.2 + .8 * en).toFixed(3) + ')';
          el.style.zIndex = String(Math.round(z * 100) + 100); el.style.opacity = ((.5 + .5 * kk) * en * vis).toFixed(3); el.style.pointerEvents = vis > .5 ? 'auto' : 'none';
        });
      }
      if (!s.still) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { dead = true; cancelAnimationFrame(raf); };
  }, [geo]);

  // drag to turn, with a little inertia
  useEffect(() => {   // two fingers spread anywhere on the stage: the sphere grows up to 2x and the orbit cards fade away; one tap anywhere (or choosing an icon) brings everything back
    const el = document;   // anywhere on the screen, not only on the sphere
    const s = st.current; s.ptr = s.ptr || new Map();
    const dist = () => { const p = [...s.ptr.values()]; return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1; };
    const zmax = () => 2;   // the sphere already fills the stage, so the 2x may go past its edge (turn the sphere to bring an icon into view)
    const dn = (e) => { if (!activeRef.current || openRef.current) return; s.ptr.set(e.pointerId, [e.clientX, e.clientY]); if (s.ptr.size === 1) s.tapDown = [e.clientX, e.clientY]; if (s.ptr.size === 2) { s.d0 = dist(); s.z0 = s.zt || 1; s.pinch = true; s.dragging = false; s.tapDown = null; } };
    const mv = (e) => { if (!s.ptr.has(e.pointerId)) return; s.ptr.set(e.pointerId, [e.clientX, e.clientY]); if (s.ptr.size === 2 && s.pinch) s.zt = Math.max(1, Math.min(zmax(), s.z0 * dist() / s.d0)); };
    const upp = (e) => {
      const was = s.ptr.size; if (!s.ptr.has(e.pointerId)) return; s.ptr.delete(e.pointerId);
      if (was === 2 && s.pinch) { s.pinch = false; s.pinchEnd = performance.now(); return; }
      if (was === 1 && s.tapDown && performance.now() - (s.pinchEnd || 0) > 350 && Math.hypot(e.clientX - s.tapDown[0], e.clientY - s.tapDown[1]) < 12 && (s.zt || 1) > 1.02) s.zt = 1;
      s.tapDown = null;
    };
    const stop = (e) => { if (activeRef.current && !openRef.current && (e.type.indexOf('gesture') === 0 || (e.touches && e.touches.length === 2))) e.preventDefault(); };   // keep the browser's own page zoom out of it
    el.addEventListener('pointerdown', dn, true); el.addEventListener('pointermove', mv, true); el.addEventListener('pointerup', upp, true); el.addEventListener('pointercancel', upp, true);
    el.addEventListener('touchmove', stop, { passive: false }); ['gesturestart', 'gesturechange'].forEach((n) => el.addEventListener(n, stop, { passive: false }));
    return () => { el.removeEventListener('pointerdown', dn, true); el.removeEventListener('pointermove', mv, true); el.removeEventListener('pointerup', upp, true); el.removeEventListener('pointercancel', upp, true); el.removeEventListener('touchmove', stop); ['gesturestart', 'gesturechange'].forEach((n) => el.removeEventListener(n, stop)); };
  }, []);
  const down = (e) => { const s = st.current; if (s.busy || open) return; s.dragging = true; s.moved = false; s.px = e.clientX; s.py = e.clientY; };
  const move = (e) => { const s = st.current; if (!s.dragging || s.pinch) return; const dx = e.clientX - s.px, dy = e.clientY - s.py; if (Math.abs(dx) + Math.abs(dy) > 3) s.moved = true; s.px = e.clientX; s.py = e.clientY; s.ry += dx * 0.006; s.rx -= dy * 0.006; if (winsRef.current.length) { s.orot += dx * .5; s.ov = dx * .5; } s.rx = Math.max(-1, Math.min(1, s.rx - dy * 0.006)); s.vel = dx * 0.003; };
  const up = () => { const s = st.current; s.dragging = false; s.rel = performance.now(); setTimeout(() => { s.moved = false; }, 30); };

  if (!geo) return null;
  const { R, S } = geo, pad = 10, houseSize = 64;
  const D = 2 * (R + S * .62), cx = geo.w / 2, cy = geo.h / 2;
  // the more cards, the wider the orbit (so they never overlap); when the screen has no more room the cards shrink a little instead
  const cw0 = Math.round(Math.max(104, Math.min(geo.w * .22, 170))), Ro0 = Math.round(Math.min(geo.w * .40, 270)), nW = wins.length;
  const need = nW * cw0 * 1.08 / (2 * Math.PI), maxR = Math.max(Ro0, geo.w / 2 - cw0 * .45);
  const Ro = Math.round(Math.min(Math.max(Ro0, need), maxR)), kc = need > Ro ? Math.max(.55, Ro / need) : 1;
  const cw = Math.round(cw0 * kc), ch = Math.round(cw * .68);
  // the orbit is lifted so that its lowest card stays above the five round buttons
  const cyo = Math.round(Math.min(cy, geo.h - 44 - Ro * .26 - ch * .62));
  const sc = Math.max(.25, Math.min(1, (Ro - cw * .5) * 2 / D));
  const wrapT = wins.length ? 'translateY(' + (cyo - cy).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')' : 'none';
  geoRef.current = geo; winsRef.current = wins; openRef.current = open; orbitRef.current = { Ro, cw, ch };
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1), ob = Math.round(R * 2 * dpr);
  return (
    <div ref={root} className="sp-stage" onClick={(e) => { if (openRef.current && !fly.current.busy && !(e.target.closest && e.target.closest('.sp-ov'))) minimize(false); }} style={{ position: 'fixed', display: active ? 'block' : 'none', left: geo.l, top: geo.t, width: geo.w, height: geo.h, zIndex: 30, overflow: 'hidden', borderRadius: 0, background: 'transparent', color: '#e9edf7', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <style>{'@keyframes sp-gl{0%,100%{box-shadow:0 0 21px 3px rgba(60,140,255,.36)}50%{box-shadow:0 0 40px 10px rgba(60,140,255,.66)}}.sp-ov.sp-glow{animation:sp-gl 3.4s ease-in-out infinite}.sp-tile{position:absolute;border-radius:27%;background:linear-gradient(155deg,rgba(255,255,255,.15),rgba(255,255,255,.035));border:1px solid rgba(255,255,255,.13);display:grid;place-items:center;cursor:pointer;transition:box-shadow .35s,border-color .35s,background .35s;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}.sp-tile svg{width:46%;height:46%;fill:none;stroke:var(--c);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px color-mix(in srgb,var(--c) 55%,transparent))}.sp-tile.sp-pick{border-color:var(--c);background:linear-gradient(155deg,color-mix(in srgb,var(--c) 28%,transparent),rgba(255,255,255,.05));box-shadow:0 0 0 1px var(--c),0 0 44px -2px var(--c)}.sp-oc{position:absolute;left:0;top:0;border-radius:9px;border:1px solid rgba(124,240,216,.55);background:linear-gradient(155deg,rgba(255,255,255,.14),rgba(255,255,255,.03));overflow:hidden;color:#dfe6f5;font-size:12px;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.15);backface-visibility:hidden}.sp-och{display:flex;align-items:center;justify-content:space-between;height:22px;padding:0 5px 0 8px;background:rgba(255,255,255,.08);color:#eaf0ff;white-space:nowrap}.sp-och b,.sp-ovh b{display:grid;place-items:center;border-radius:50%;background:#f09595;color:#14284a;font-weight:500;cursor:pointer}.sp-och b{width:16px;height:16px;font-size:12px}.sp-nb{font-style:normal;display:flex;align-items:center;gap:2px;margin:0 6px 0 auto;color:#ff7a70;font-size:12px;font-weight:600;text-shadow:0 0 8px rgba(255,90,80,.7)}.sp-nb0{color:rgba(255,255,255,.55);text-shadow:none}.sp-nb0 svg{animation:none!important}.sp-nb svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transform-origin:50% 8%}@media (prefers-reduced-motion:no-preference){.sp-nb svg{animation:sp-ring 2.2s ease-in-out infinite}}@keyframes sp-ring{0%,60%,100%{transform:rotate(0)}68%{transform:rotate(16deg)}76%{transform:rotate(-14deg)}84%{transform:rotate(8deg)}92%{transform:rotate(0)}}.sp-ocb{padding:7px 9px;color:#b9c6e6}.sp-live{display:inline-block;width:7px;height:7px;border-radius:50%;background:#7cf0d8;margin-left:6px;box-shadow:0 0 0 0 rgba(124,240,216,.7);animation:spl 1.6s infinite}@keyframes spl{70%{box-shadow:0 0 0 7px rgba(124,240,216,0)}100%{box-shadow:0 0 0 0 rgba(124,240,216,0)}}.sp-ov{border-radius:12px;border:1px solid rgba(124,240,216,.6);overflow:hidden;box-shadow:0 10px 50px rgba(0,0,0,.5);background:linear-gradient(155deg,rgba(255,255,255,.14),rgba(255,255,255,.03));color:#dfe6f5;transition-property:left,top,width,height,transform,opacity,background-color}.sp-ov.sp-solid{background:#e9eef2;color:#14284a}.sp-ovh{position:absolute;left:0;right:0;top:0;height:34px;display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 14px;font-size:14px;background:rgba(255,255,255,.08);color:#eaf0ff}.sp-ov.sp-solid .sp-ovh{background:#14284a;color:#dfe6f5}.sp-ovh div{display:flex;gap:8px}.sp-ovh b{width:24px;height:24px;font-size:16px;background:#cfd8e6}.sp-ovh b.x{background:#f09595}.sp-ovb{position:absolute;left:0;right:0;top:34px;bottom:0}'}</style>
      <canvas ref={starC} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      <div ref={wrap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', perspective: 1100, transformOrigin: '50% 50%', transition: 'transform .8s cubic-bezier(.6,0,.25,1),opacity .7s', transform: wrapT, zIndex: 8, cursor: 'grab', opacity: open ? .4 : 1, transitionProperty: 'transform,opacity' }}>
        <div ref={sph} style={{ width: 0, height: 0, position: 'relative', transformStyle: 'preserve-3d' }}>
          <canvas ref={orbC} width={ob} height={ob} style={{ position: 'absolute', left: -R, top: -R, width: R * 2, height: R * 2, pointerEvents: 'none' }} />
          {tiles.map((t, i) => (
            <div key={t.k} ref={(el) => { tileEls.current[i] = el; }} className="sp-tile" role="button" tabIndex={0} aria-label={t.n} title={t.n} onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === 'Enter') tap(i); }} style={{ '--c': t.c || PAL[i % PAL.length], left: -S / 2, top: -S / 2, width: S, height: S }}>
              <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: IC[t.i] }} />
            </div>
          ))}
        </div>
      </div>
      <div style={{ position: 'absolute', left: '50%', top: cyo, width: 0, height: 0, perspective: 900, perspectiveOrigin: '50% 38%', zIndex: 9, pointerEvents: 'none', opacity: open ? .4 : 1, transition: 'opacity .7s' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformStyle: 'preserve-3d', transform: 'rotateX(-14deg)' }}>
          {wins.map((k) => (
            <div key={k} ref={(el) => { if (el) cardEls.current[k] = el; else delete cardEls.current[k]; }} className="sp-oc" role="button" tabIndex={0} aria-label={'Open ' + DEFS[k].t} style={{ width: cw, height: ch, pointerEvents: 'auto' }}
              onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
              onClick={() => { if (!st.current.moved) openWin(k); }} onKeyDown={(e) => { if (e.key === 'Enter') openWin(k); }}>
              <div className="sp-och"><span>{DEFS[k].t}{k === 'sina' && sinaLive && <i className="sp-live" />}</span>{<em className={'sp-nb' + (badge(k) > 0 ? '' : ' sp-nb0')} aria-label={badge(k) ? badge(k) + ' new' : 'No news'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 003.4 0" /></svg>{badge(k) > 0 ? badge(k) : ''}</em>}<b role="button" aria-label="Close" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); if (!open) setWins((w) => w.filter((x) => x !== k)); }}>{'×'}</b></div>
              <div className="sp-ocb">{k === 'sina' && sinaLive ? 'Live, still listening' : DEFS[k].s}</div>
            </div>
          ))}
        </div>
      </div>
      <canvas ref={houseC} width={houseSize * 2} height={houseSize * 2} role="button" tabIndex={0} aria-label="Open the 3D model" onClick={() => { if (!open && !st.current.busy) summon('model'); }} onKeyDown={(e) => { if (e.key === 'Enter' && !open) summon('model'); }} style={{ position: 'absolute', left: pad - 2, top: pad - 2, width: houseSize, height: houseSize, zIndex: 12, cursor: 'pointer', opacity: open ? 0 : 1, pointerEvents: open ? 'none' : 'auto', transition: 'opacity .3s' }} />
      <div aria-hidden={false} style={{ position: 'absolute', right: 0, top: 0, width: 118, height: 118, zIndex: 12, pointerEvents: 'none', opacity: open ? 0 : 1, transition: 'opacity .3s' }}>
        {(() => {   // the name of the project we are in is written round the red orb like a clock face, turning clockwise; the text closes the circle
          const nm = String(job || '').toUpperCase().slice(0, 28), Rr = 40, circ = 2 * Math.PI * Rr, n = Math.max(1, Math.round(circ / ((nm.length + 5) * 6.6))), txt = (nm + '  \u2022  ').repeat(n);
          return (
            <svg viewBox="0 0 118 118" width="118" height="118" style={{ position: 'absolute', left: 0, top: 0 }}>
              <defs><path id="sp-pring" d={'M59 59 m-' + Rr + ' 0 a' + Rr + ' ' + Rr + ' 0 1 1 ' + 2 * Rr + ' 0 a' + Rr + ' ' + Rr + ' 0 1 1 -' + 2 * Rr + ' 0'} /></defs>
              <g>
                <animateTransform attributeName="transform" type="rotate" from="0 59 59" to="360 59 59" dur="40s" repeatCount="indefinite" />
                <text fontSize="10" fontWeight="600" letterSpacing="1" fill="#ff8a80" stroke="rgba(120,0,0,.55)" strokeWidth=".4" textLength={circ - 2} lengthAdjust="spacing"><textPath href="#sp-pring">{txt}</textPath></text>
              </g>
            </svg>
          );
        })()}
        <canvas ref={projC} width={houseSize * 2} height={houseSize * 2} role="button" tabIndex={0} aria-label="Open the project" onClick={() => { if (!open && !st.current.busy) summon('project'); }} onKeyDown={(e) => { if (e.key === 'Enter' && !open) summon('project'); }} style={{ position: 'absolute', left: 27, top: 27, width: houseSize, height: houseSize, cursor: 'pointer', pointerEvents: open ? 'none' : 'auto' }} />
      </div>
      <div ref={ovRef} className={'sp-ov' + (alertOn && open ? ' sp-glow' : '')} style={{ display: 'none', position: 'absolute', zIndex: 20 }}>
        <div className="sp-ovh"><span>{open ? DEFS[open].t : ''}</span><div style={{ display: 'flex', alignItems: 'center' }}>{open && <em className={'sp-nb' + ((counts[open] || 0) > 0 ? '' : ' sp-nb0')} style={{ margin: '0 8px 0 0' }} aria-label={(counts[open] || 0) ? (counts[open]) + ' new' : 'No news'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 003.4 0" /></svg>{(counts[open] || 0) > 0 ? counts[open] : ''}</em>}<b role="button" aria-label="Minimize" onClick={() => minimize(false)}>{'–'}</b><b className="x" role="button" aria-label="Close" onClick={() => minimize(true)}>{'×'}</b></div></div>
        <div className="sp-ovb">{showBody && open === 'model' && <ModelSlot element="" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />}
          {showBody && open === 'issues' && (inspAll ? <NodeSlot pick={() => Array.from(document.querySelectorAll('body > main > :not(.v3-wrap)'))} /> : <SphereInspect job={job} onAll={() => setInspAll(true)} />)}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, display: open === 'sina' ? 'block' : 'none' }}>{sinaLive && <SinaSlot active={active} />}</div>
          {showBody && open === 'weather' && <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'auto', background: '#fff' }}><WeatherTab job={job} bare /></div>}
          {showBody && open === 'icard' && <SphereIssues job={job} />}
          {showBody && open === 'isearch' && <IssueSearchPanel job={job} />}
          {showBody && open === 'email' && <SphereMail job={job} />}
          {showBody && open === 'aplan' && <SphereAPs job={job} />}
          {showBody && open === 'ptrack' && <SphereParcels job={job} />}
          {showBody && open === 'loc' && <SphereLocation job={job} />}
          {showBody && open === 'call' && <SphereCallSheet job={job} />}
          {showBody && open === 'handy' && <SphereHandyman job={job} />}
          {showBody && open === 'follow' && <NodeSlot pick={() => Array.from(document.querySelectorAll('body > .ms-follow'))} />}
          {showBody && open && FRAMES[open] && <iframe title={DEFS[open].t} src={FRAMES[open]} onLoad={(e) => fitFrame(e.target, open)} allow="camera; microphone; geolocation" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', border: 0, background: '#fff' }} />}</div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 8, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, fontSize: 12.5, color: '#c9d1e3', pointerEvents: 'none', zIndex: 9 }}>
        <i style={{ width: 8, height: 8, borderRadius: 4, background: '#7cf0d8', flex: 'none' }} /><span style={{ maxWidth: '60%' }}>{status}</span>
      </div>
      <button type="button" onClick={onClassic} style={{ position: 'absolute', left: 8, bottom: 6, zIndex: 11, border: '1px solid rgba(255,255,255,.18)', background: 'rgba(255,255,255,.06)', color: '#aeb6c9', borderRadius: 14, padding: '4px 10px', fontSize: 11.5, cursor: 'pointer', opacity: open ? 0 : 1, pointerEvents: open ? 'none' : 'auto' }}>Classic view</button>
    </div>
  );
}

export default function AgentSphere({ job, tab, admin }) {
  const [on, setOn] = useState(null);
  useEffect(() => {
    try { const q = new URLSearchParams(location.search).get('sphere'); if (q === '0' || q === '1') ls.set('ss-sphere', q); } catch (e) { /* ignore */ }
    setOn(ls.get('ss-sphere') !== '0');
  }, []);
  const active = !!job && tab === 'ai' && on === true;
  useEffect(() => { document.body.classList.toggle('ms-sphere', active); return () => document.body.classList.remove('ms-sphere'); }, [active]);
  const flip = (v) => { ls.set('ss-sphere', v ? '1' : '0'); setOn(v); setTimeout(() => window.dispatchEvent(new Event('resize')), 80); };
  if (!job || on === null) return null;
  if (!on) return tab !== 'ai' ? null : <button type="button" className="sp-pill" onClick={() => flip(true)} style={{ position: 'fixed', right: 14, bottom: 96, zIndex: 41, border: '1px solid #cdbff7', background: '#fff', color: '#5b3fd0', borderRadius: 18, padding: '7px 14px', fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,.12)' }}>Sphere view</button>;
  return <Stage job={job} admin={admin} active={tab === 'ai'} onClassic={() => flip(false)} />;
}
