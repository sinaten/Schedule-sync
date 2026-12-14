'use client';
import { useEffect, useRef, useState } from 'react';
import Viewer3D from '../../Viewer3D';

// The small window (pop-up) of the Maintenance player that shows ONE element. It is a page of its own, so its model never touches the player's model.
// Camera: the saved angle "(AN n)" if the text has it, else the angle the player had when the link was pressed (cam=...).
// Modes: rotate (slow turn around the element), fixed (as it is, no move, no zoom), zoom (camera goes close to the element).
export default function Pop({ job, el, an, mode, cam }) {
  const [msg, setMsg] = useState('');
  const base = useRef(null), mode0 = useRef(mode);
  useEffect(() => { document.body.classList.add('maint-frame', 'maint-pop'); return () => document.body.classList.remove('maint-frame', 'maint-pop'); }, []);
  useEffect(() => {
    let dead = false, t0 = 0;
    const V = () => window.NOP_VIEWER;
    const dbid = () => (window.__ssById ? window.__ssById[parseInt(el, 10)] : null);
    const center = () => {
      try {
        const v = V(), d = dbid(), T = window.THREE, tree = v.model.getInstanceTree(), fl = v.model.getFragmentList();
        const bb = new T.Box3(), tmp = new T.Box3();
        tree.enumNodeFragments(d, (f) => { fl.getWorldBounds(f, tmp); bb.union(tmp); }, true);
        return bb.isEmpty() ? null : bb.getCenter(new T.Vector3());
      } catch (e) { return null; }
    };
    const mark = () => { try { const v = V(), T = window.THREE; v.setGhosting(true); v.isolate([dbid()]); v.setThemingColor(dbid(), new T.Vector4(0.94, 0.15, 0.15, 1), v.model, true); v.impl.invalidate(true, true, true); } catch (e) { /* ignore */ } };   // the element red, the rest of the model faded
    const orbit = (on) => window.dispatchEvent(new CustomEvent('ss-orbit', { detail: { on, speed: 3 } }));
    const apply = async (md) => {
      orbit(false);
      try { if (window.__ssWalk) { window.__ssWalk = false; V().setActiveNavigationTool('orbit'); } } catch (e) { /* ignore */ }
      if (base.current) await window.__ssGoCam({ cam: base.current.cam, view: base.current.view });
      if (md === 'zin') { window.__ssGoElement && window.__ssGoElement(el); }
      else if (md === 'zout') { try { V().fitToView(); } catch (e) { /* ignore */ } }
      else if (md === 'rotate') {
        const c = center();
        try { if (c) { V().navigation.setTarget(c); V().impl.invalidate(true, true, true); } } catch (e) { /* ignore */ }
        setTimeout(() => orbit(true), 400);
      }
    };
    const start = async () => {
      if (!dbid()) { setMsg('Element ' + el + ' is not in this model.'); return; }
      let view = '', c = null, vm = '';
      if (an) {
        try { const j = await fetch('/api/camviews?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()); const v = ((j && j.views) || []).find((x) => String(x.n) === String(an)); if (v) { c = v.cam; view = v.view || ''; vm = v.mode || ''; } } catch (e) { /* ignore */ }
      }
      if (!c && cam) { try { c = JSON.parse(cam); } catch (e) { /* ignore */ } }
      if (!c) c = window.__ssGetCam();
      base.current = { cam: c, view };
      mark(); setTimeout(mark, 1500); setTimeout(mark, 4000);
      await apply(vm || ({ zoom: 'zin', rotate: 'rotate', fixed: 'fixed' })[mode0.current] || 'rotate');
    };
    const tick = () => {
      if (dead) return;
      const ok = window.__ssById && window.__ssGetCam && window.__ssGetCam() && window.__ssGoCam && V() && V().model;
      if (ok) { start(); return; }
      if (Date.now() - t0 > 60000) { setMsg('The model did not load.'); return; }
      setTimeout(tick, 400);
    };
    t0 = Date.now(); tick();
    const f = (e) => { const d = e.data; if (e.origin === location.origin && d && d.type === 'pop-mode' && base.current) { mode0.current = d.mode; apply(d.mode); } };
    window.addEventListener('message', f);
    return () => { dead = true; window.removeEventListener('message', f); orbit(false); };
  }, [job, el, an]);
  return (
    <div style={{ position: 'relative', background: '#fff', minHeight: '100vh' }}>
      <Viewer3D job={job} hideSheet />
      {msg && <div style={{ position: 'absolute', left: 8, right: 8, top: 8, background: '#fff3cd', border: '1px solid #e0c36a', borderRadius: 8, padding: '8px 10px', fontSize: 14 }}>{msg}</div>}
    </div>);
}
