'use client';
import { useEffect, useRef, useState } from 'react';

// Loading cover for the 3D model: the same green glass orb with the turning house as the AI tab (copied from app/AgentSphere.js, drawHouse).
// It covers Autodesk's own loading page while the model really loads, stays at least 2 seconds, then fades away.
// OFF SWITCH: set HOUSE_LOADER to false (or: git revert / git checkout undo-before-logo -- app/Viewer3D.js and delete this file).
export const HOUSE_LOADER = false;
export const HOUSE_MIN_MS = 2000;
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

export function HouseLoader({ show, pct, style }) {
  const cv = useRef(null);
  useEffect(() => {
    if (!show) return undefined;
    let raf = 0, dead = false; const t0 = Date.now();
    const loop = () => { if (dead) return; if (cv.current) drawHouse(cv.current, (Date.now() - t0) / 1000); raf = requestAnimationFrame(loop); };
    loop();
    return () => { dead = true; cancelAnimationFrame(raf); };
  }, [show]);
  return (
    <div aria-hidden={!show} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, background: 'radial-gradient(ellipse 85% 58% at 50% 46%,#1c2f5e 0%,#0e1836 38%,#070c1e 70%,#03050d 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: show ? 1 : 0, pointerEvents: show ? 'auto' : 'none', visibility: show ? 'visible' : 'hidden', transition: show ? 'none' : 'opacity .6s, visibility 0s .6s', ...style }}>
      <canvas ref={cv} width={360} height={360} style={{ width: 130, height: 130 }} />
      <div style={{ marginTop: -6, fontSize: 24, fontWeight: 600, letterSpacing: 5, color: '#eafff5', textShadow: '0 0 14px rgba(120,255,190,.8)' }}>SINA <span style={{ color: '#8ff5cf' }}>AI</span></div>
      <div style={{ width: 130, height: 3, borderRadius: 3, background: 'rgba(255,255,255,.15)', overflow: 'hidden' }}><div style={{ height: '100%', width: Math.max(4, pct || 0) + '%', background: 'linear-gradient(90deg,#4fe3a8,#7cf0d8)', transition: 'width .3s' }} /></div>
      <div style={{ fontSize: 12, color: '#aeb6c9' }}>{pct ? 'Opening model… ' + pct + '%' : 'Opening model…'}</div>
    </div>
  );
}

// the same behaviour for the other model windows: start() when the viewer is created, watch(A, viewer) for the real %, stop() when the model is loaded (kept at least HOUSE_MIN_MS)
export function useHouseLoad() {
  const [ld, setLd] = useState(false), [pct, setPct] = useState(0), t0 = useRef(0), tm = useRef(0);
  useEffect(() => () => clearTimeout(tm.current), []);
  return {
    ld, pct,
    start: () => { if (!HOUSE_LOADER) return; t0.current = Date.now(); setPct(0); setLd(true); clearTimeout(tm.current); tm.current = setTimeout(() => setLd(false), 90000); },
    watch: (A, vw) => { if (!HOUSE_LOADER) return; try { vw.addEventListener(A.PROGRESS_UPDATE_EVENT, (e) => { if (e && typeof e.percent === 'number') setPct(Math.max(0, Math.min(100, Math.round(e.percent)))); }); } catch (e2) { /* ignore */ } },
    stop: () => { clearTimeout(tm.current); tm.current = setTimeout(() => setLd(false), Math.max(0, HOUSE_MIN_MS - (Date.now() - t0.current))); },
  };
}
