'use client';
import { useEffect, useRef, useState } from 'react';
import ModelSlot from './ModelSlot';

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
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
};
const tilesFor = (admin) => [
  { k: 'issue', n: 'New issue', i: 'pen' },
  { k: 'model', n: '3D model', i: 'box' },
  { k: 'issues', n: 'Inspection', i: 'clip' },
  { k: 'follow', n: 'Follow-up', i: 'bell' },
  { k: 'home', n: 'Jobs', i: 'grid' },
  { k: 'scan', n: 'Scan QR', i: 'qr' },
  { k: 'sina', n: 'Sina', i: 'msg' },
  ...(admin ? [{ k: 'admin', n: 'Admin', i: 'gear' }] : []),
];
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
const rgba = (v, a) => 'rgba(' + v.map(Math.round).join(',') + ',' + a + ')';
const lerp = (x, y, k) => x + (y - x) * k;
const ease = (p) => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const OP = [{ a: [140, 110, 255], b: [70, 170, 255], h: [230, 220, 255], size: 1, en: .35 }, { a: [40, 120, 255], b: [120, 210, 255], h: [255, 255, 255], size: 1.32, en: 1 }];

function Stage({ job, admin, onClassic }) {
  const tiles = useRef(tilesFor(admin)).current;
  const root = useRef(null), wrap = useRef(null), sph = useRef(null), orbC = useRef(null), houseC = useRef(null);
  const tileEls = useRef([]);
  const starC = useRef(null);
  const [geo, setGeo] = useState(null);          // { l, t, w, h } of the stage, R, S
  const [winOpen, setWinOpen] = useState(false);
  const [winBody, setWinBody] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [status, setStatus] = useState('Tap an icon, or press Sina');
  const st = useRef({ rx: -.18, ry: 0, vel: 0, anim: null, dragging: false, moved: false, px: 0, py: 0, busy: false, mode: 0, speakUntil: 0, last: 0, R: 160, S: 60, still: false });

  // the stage fills the space between the tabs and the bottom buttons
  useEffect(() => {
    const phone = () => window.matchMedia('(pointer:coarse) and (max-width:1024px)').matches;
    const measure = () => {
      const tw = document.querySelector('.ms-tabs-wrap'), bot = document.querySelector('.ms-bot');
      const top = Math.round((tw ? tw.getBoundingClientRect().bottom : 120) + 4);
      const ph = phone();
      const land = !ph && window.innerWidth > window.innerHeight * 1.15;   // landscape tablet / laptop: the five buttons move under the sphere (right column)
      const left = ph ? 0 : land ? 8 : 112, right = ph ? 0 : 8;
      const bottom = ph && bot ? Math.round(bot.getBoundingClientRect().top - 6) : window.innerHeight - (land ? 8 : 12);
      const w = Math.max(200, window.innerWidth - left - right), h = Math.max(240, bottom - top);
      const rw = land ? Math.round(Math.max(300, Math.min(w * .34, 420))) : 0;
      document.body.classList.toggle('ms-sp-land', land);
      document.documentElement.style.setProperty('--sp-rw', rw + 'px');
      const R = Math.min(w * .4, h * .36, 300), S = Math.round(Math.max(46, Math.min(88, R * .36)));
      st.current.R = R; st.current.S = S;
      document.documentElement.style.setProperty('--sp-left', left + 'px'); document.documentElement.style.setProperty('--sp-top', top + 'px'); document.documentElement.style.setProperty('--sp-bot', Math.max(0, window.innerHeight - bottom) + 'px');
      setGeo({ l: left, t: top, w, h, R, S, land, rw });
    };
    measure();
    const t = setTimeout(measure, 300);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); document.body.classList.remove('ms-sp-land'); document.documentElement.style.removeProperty('--sp-rw'); document.documentElement.style.removeProperty('--sp-left'); document.documentElement.style.removeProperty('--sp-top'); document.documentElement.style.removeProperty('--sp-bot'); };
  }, []);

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
    if (k === 'issue') { setIssueOpen(true); setStatus('New issue'); }
    else if (k === 'model') { setWinOpen(true); setStatus('Model is open'); }
    else if (k === 'issues' || k === 'follow') window.dispatchEvent(new CustomEvent('ss-set-tab', { detail: k }));
    else if (k === 'home') location.href = '/';
    else if (k === 'scan') location.href = '/scan';
    else if (k === 'sina') window.dispatchEvent(new Event('ss-guide'));
    else if (k === 'admin') location.href = '/admin';
  };
  const tap = (i) => {
    const s = st.current;
    if (s.moved || s.busy || winOpen || issueOpen) return;
    s.busy = true; speak(1300); setStatus('Opening ' + tiles[i].n + '…');
    tileEls.current[i] && tileEls.current[i].classList.add('sp-pick');
    focusOn(i, () => setTimeout(() => { act(tiles[i].k); s.busy = false; if (tileEls.current[i]) tileEls.current[i].classList.remove('sp-pick'); }, 150));
  };

  // close things
  const closeWin = () => { setWinBody(false); setWinOpen(false); setStatus('Tap an icon, or press Sina'); };
  const closeIssue = () => { setIssueOpen(false); setStatus('Tap an icon, or press Sina'); };
  useEffect(() => { document.body.classList.toggle('ms-sp-issue', issueOpen); return () => document.body.classList.remove('ms-sp-issue'); }, [issueOpen]);
  useEffect(() => { if (!winOpen) return undefined; const t = setTimeout(() => setWinBody(true), 650); return () => clearTimeout(t); }, [winOpen]);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') { if (winOpen) closeWin(); else if (issueOpen) closeIssue(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [winOpen, issueOpen]);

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
      const R = s.R, sec = t / 1000, dt = Math.min(50, t - (s.last || t)); s.last = t;
      if (s.anim) { const p = Math.min(1, (t - s.anim.t0) / s.anim.d), e = ease(p); s.rx = s.anim.rx0 + (s.anim.rx1 - s.anim.rx0) * e; s.ry = s.anim.ry0 + (s.anim.ry1 - s.anim.ry0) * e; if (p >= 1) { const cb = s.anim.cb; s.anim = null; if (cb) cb(); } }
      else if (!s.dragging && !s.still) { s.ry += 0.00017 * dt + s.vel; s.vel *= 0.94; s.rx += (-.18 - s.rx) * 0.03; }
      // orb: speaking (bigger, pulsing) for a moment after a tap, otherwise calm
      const mode = t < s.speakUntil ? 1 : 0, T = OP[mode];
      ['a', 'b', 'h'].forEach((n) => { cur[n] = cur[n].map((v, i) => lerp(v, T[n][i], .06)); }); cur.en = lerp(cur.en, T.en, .06);
      let tg = T.size; if (mode === 1) tg += .14 * Math.abs(Math.sin(sec * 6.1) * Math.cos(sec * 2.3 + .7));
      cur.size = lerp(cur.size, tg, .12);
      if (sph.current) sph.current.style.transform = 'translateZ(' + (-R) + 'px) rotateX(' + s.rx + 'rad) rotateY(' + s.ry + 'rad)';
      const sx = Math.sin(s.rx), cx = Math.cos(s.rx), sy = Math.sin(s.ry), cy = Math.cos(s.ry), push = R * (1 + (cur.size - 1) * 0.4);
      place.current.forEach((p, i) => {
        const el = tileEls.current[i]; if (!el) return;
        el.style.transform = 'rotateY(' + p.lon + 'rad) rotateX(' + p.lat + 'rad) translateZ(' + push + 'px)';
        const cl = Math.cos(p.lat), x = cl * Math.sin(p.lon), y = -Math.sin(p.lat), z = cl * Math.cos(p.lon), z2 = y * sx + (-x * sy + z * cy) * cx, k = (z2 + 1) / 2;
        el.style.opacity = (0.07 + 0.93 * Math.pow(k, 1.7)).toFixed(3); el.style.pointerEvents = z2 > 0.25 ? 'auto' : 'none';
      });
      // plasma orb (always faces the screen)
      const W = orb.width, C = W / 2, k = W / (2 * R), rad = R * 0.25 * k * cur.size, spd = .4 + cur.en * 1.6;
      oc.clearRect(0, 0, W, W);
      let g = oc.createRadialGradient(C, C, rad * .5, C, C, rad * 2.6); g.addColorStop(0, rgba(cur.a, .32 * (.6 + cur.en * .5))); g.addColorStop(1, rgba(cur.a, 0)); oc.fillStyle = g; oc.beginPath(); oc.arc(C, C, Math.min(C, rad * 2.6), 0, 7); oc.fill();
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
      const sc2 = starC.current;
      if (sc2) { if (!stars.length) for (let q = 0; q < 70; q++) stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + .4, p: Math.random() * 6, sp: .4 + Math.random() * 1.2 }); const sw = sc2.clientWidth * 2, sh = sc2.clientHeight * 2; if (sc2.width !== sw) { sc2.width = sw; sc2.height = sh; } const sx2 = sc2.getContext('2d'); sx2.clearRect(0, 0, sw, sh); stars.forEach((q) => { sx2.fillStyle = 'rgba(220,230,255,' + (.2 + .5 * Math.abs(Math.sin(sec * q.sp + q.p))).toFixed(2) + ')'; sx2.beginPath(); sx2.arc(q.x * sw, q.y * sh, q.r, 0, 7); sx2.fill(); }); }
      if (!s.still) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { dead = true; cancelAnimationFrame(raf); };
  }, [geo]);

  // drag to turn, with a little inertia
  const down = (e) => { const s = st.current; if (s.busy || winOpen || issueOpen) return; s.dragging = true; s.moved = false; s.px = e.clientX; s.py = e.clientY; };
  const move = (e) => { const s = st.current; if (!s.dragging) return; const dx = e.clientX - s.px, dy = e.clientY - s.py; if (Math.abs(dx) + Math.abs(dy) > 3) s.moved = true; s.px = e.clientX; s.py = e.clientY; s.ry += dx * 0.006; s.rx = Math.max(-1, Math.min(1, s.rx - dy * 0.006)); s.vel = dx * 0.003; };
  const up = () => { const s = st.current; s.dragging = false; setTimeout(() => { s.moved = false; }, 30); };

  useEffect(() => {
    const el = document.documentElement.style;
    if (geo && geo.land && (winOpen || issueOpen)) {
      const ss = Math.round(Math.min((geo.w - (Math.max(260, Math.min(Math.round(Math.max(200, geo.h - 20) * 1.5), geo.w - geo.rw - 30)) + 20) - 10) * .4, 120)), rx0 = 10 + Math.max(260, Math.min(Math.round(Math.max(200, geo.h - 20) * 1.5), geo.w - geo.rw - 30)) + 10;
      el.setProperty('--sp-pl', (geo.l + rx0) + 'px'); el.setProperty('--sp-pw', (geo.w - rx0 - 10) + 'px'); el.setProperty('--sp-pt', (geo.t + 10 + ss + 10) + 'px'); el.setProperty('--sp-pb', (window.innerHeight - (geo.t + geo.h - 64 - 20)) + 'px');
    }
    return () => { ['--sp-pl', '--sp-pw', '--sp-pt', '--sp-pb'].forEach((k) => el.removeProperty(k)); };
  }, [geo, winOpen, issueOpen]);

  if (!geo) return null;
  const { R, S } = geo, pad = 10;
  const land = !!geo.land, barH = 64;   // landscape: window on the left as big as it can be, sphere at normal size above the five buttons on the right
  const D = 2 * (R + S * .62), winTop = pad, houseSize = 64;
  const winH = land ? Math.max(200, geo.h - pad * 2) : Math.max(200, Math.round(geo.h * 0.58));
  const winW = land ? Math.max(260, Math.min(Math.round(winH * 1.5), geo.w - geo.rw - pad * 3)) : geo.w - pad * 2;
  let sc, tx, ty, panel = null;
  if (land) {
    const rx0 = pad + winW + pad, rw = geo.w - rx0 - pad, ah = geo.h - barH - pad * 3;
    if (winOpen || issueOpen) {   // something is open: the sphere shrinks to the top of the right column and the space under it is left free for the opened page
      const ss = Math.round(Math.min(rw * .4, 120));
      sc = ss / D; tx = rx0 + rw / 2; ty = pad + ss / 2;
      panel = { l: geo.l + rx0, t: geo.t + pad + ss + 10, w: rw, b: window.innerHeight - (geo.t + geo.h - barH - pad * 2), top: pad + ss + 10, rx0 };
    } else {
      sc = Math.max(.3, Math.min(1, rw / D, ah / D));
      tx = rx0 + rw / 2; ty = pad + ah / 2;
    }
  } else {
    // free strip under the window: the sphere is scaled to fit it and put in the bottom-right corner
    const free = geo.h - (winTop + winH) - 2 * 8;
    sc = Math.max(.14, Math.min(.5, free / D)); tx = geo.w - pad - D * sc / 2; ty = winTop + winH + 8 + free / 2;
  }
  const cx = geo.w / 2, cy = geo.h / 2;
  const wrapT = (winOpen || (land && issueOpen)) ? 'translate(' + (tx - cx).toFixed(1) + 'px,' + (ty - cy).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')' : 'none';
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1), ob = Math.round(R * 2 * dpr);
  return (
    <div ref={root} className="sp-stage" style={{ position: 'fixed', left: geo.l, top: geo.t, width: geo.w, height: geo.h, zIndex: 30, overflow: 'hidden', borderRadius: 0, background: 'transparent', color: '#e9edf7', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <style>{'.sp-tile{position:absolute;border-radius:27%;background:linear-gradient(155deg,rgba(255,255,255,.15),rgba(255,255,255,.035));border:1px solid rgba(255,255,255,.13);display:grid;place-items:center;cursor:pointer;transition:box-shadow .35s,border-color .35s,background .35s;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}.sp-tile svg{width:46%;height:46%;fill:none;stroke:var(--c);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px color-mix(in srgb,var(--c) 55%,transparent))}.sp-tile.sp-pick{border-color:var(--c);background:linear-gradient(155deg,color-mix(in srgb,var(--c) 28%,transparent),rgba(255,255,255,.05));box-shadow:0 0 0 1px var(--c),0 0 44px -2px var(--c)}'}</style>
      <canvas ref={starC} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      <div ref={wrap} onClick={() => { if (winOpen) closeWin(); else if (land && issueOpen) closeIssue(); }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', perspective: 1100, transformOrigin: '50% 50%', transition: 'transform .8s cubic-bezier(.6,0,.25,1)', transform: wrapT, zIndex: 8, cursor: winOpen ? 'pointer' : 'grab' }}>
        <div ref={sph} style={{ width: 0, height: 0, position: 'relative', transformStyle: 'preserve-3d' }}>
          <canvas ref={orbC} width={ob} height={ob} style={{ position: 'absolute', left: -R, top: -R, width: R * 2, height: R * 2, pointerEvents: 'none' }} />
          {tiles.map((t, i) => (
            <div key={t.k} ref={(el) => { tileEls.current[i] = el; }} className="sp-tile" role="button" tabIndex={0} aria-label={t.n} title={t.n} onClick={() => tap(i)} onKeyDown={(e) => { if (e.key === 'Enter') tap(i); }} style={{ '--c': PAL[i % PAL.length], left: -S / 2, top: -S / 2, width: S, height: S }}>
              <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: IC[t.i] }} />
            </div>
          ))}
        </div>
      </div>
      <canvas ref={houseC} width={houseSize * 2} height={houseSize * 2} role="button" tabIndex={0} aria-label="Open the 3D model" onClick={() => { if (!winOpen && !issueOpen && !st.current.busy) { speak(900); setWinOpen(true); setStatus('Model is open'); } }} onKeyDown={(e) => { if (e.key === 'Enter' && !winOpen) setWinOpen(true); }} style={{ position: 'absolute', left: pad - 2, top: pad - 2, width: houseSize, height: houseSize, zIndex: 12, cursor: 'pointer', opacity: winOpen ? 0 : 1, pointerEvents: winOpen ? 'none' : 'auto', transition: 'opacity .3s' }} />
      <div aria-hidden={!winOpen} style={{ position: 'absolute', left: pad, top: winTop, width: winOpen ? winW : houseSize - 8, height: winOpen ? winH : houseSize - 8, borderRadius: winOpen ? 18 : '50%', overflow: 'hidden', background: '#0d1424', border: '1px solid rgba(124,240,216,.5)', opacity: winOpen ? 1 : 0, pointerEvents: winOpen ? 'auto' : 'none', zIndex: 10, transition: 'width .8s cubic-bezier(.6,0,.25,1),height .8s cubic-bezier(.6,0,.25,1),border-radius .8s,opacity .25s' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 10px 0 14px', fontSize: 13, opacity: winBody ? 1 : 0, transition: 'opacity .3s' }}>
          <span>3D model</span>
          <button type="button" aria-label="Close the model" onClick={closeWin} style={{ width: 32, height: 32, borderRadius: 16, border: 0, background: 'rgba(255,255,255,.12)', color: '#e9edf7', fontSize: 18, cursor: 'pointer' }}>{'×'}</button>
        </div>
        {winBody && <ModelSlot element="" style={{ position: 'absolute', left: 0, right: 0, top: 42, bottom: 0 }} />}
      </div>
      {issueOpen && (
        <div style={{ position: 'absolute', left: panel ? panel.rx0 : 0, right: panel ? pad : 0, top: panel ? panel.top : 0, borderRadius: panel ? '14px 14px 0 0' : 0, height: 44, zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', background: 'rgba(7,11,23,.96)', fontSize: 14 }}>
          <span>New issue</span>
          <button type="button" aria-label="Close" onClick={closeIssue} style={{ width: 34, height: 34, borderRadius: 17, border: 0, background: 'rgba(255,255,255,.12)', color: '#e9edf7', fontSize: 20, cursor: 'pointer' }}>{'×'}</button>
        </div>
      )}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 8, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, fontSize: 12.5, color: '#c9d1e3', pointerEvents: 'none', zIndex: 9 }}>
        <i style={{ width: 8, height: 8, borderRadius: 4, background: '#7cf0d8', flex: 'none' }} /><span style={{ maxWidth: '60%' }}>{status}</span>
      </div>
      <button type="button" onClick={onClassic} style={{ position: 'absolute', left: 8, bottom: 6, zIndex: 11, border: '1px solid rgba(255,255,255,.18)', background: 'rgba(255,255,255,.06)', color: '#aeb6c9', borderRadius: 14, padding: '4px 10px', fontSize: 11.5, cursor: 'pointer', opacity: winOpen ? 0 : 1, pointerEvents: winOpen ? 'none' : 'auto' }}>Classic view</button>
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
  if (!job || tab !== 'ai' || on === null) return null;
  if (!on) return <button type="button" className="sp-pill" onClick={() => flip(true)} style={{ position: 'fixed', right: 14, bottom: 96, zIndex: 41, border: '1px solid #cdbff7', background: '#fff', color: '#5b3fd0', borderRadius: 18, padding: '7px 14px', fontSize: 13, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,.12)' }}>Sphere view</button>;
  return <Stage job={job} admin={admin} onClassic={() => flip(false)} />;
}
