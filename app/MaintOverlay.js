'use client';
import { useEffect, useRef, useState } from 'react';

// The window where Sina plays a Maintenance item. Sina opens it ('ss-maint-open'), moves it ('ss-maint-goto') and closes it ('ss-maint-close').
// Inside is the player page (/maint/frame), so its own 3D model never touches the project's model.
export default function MaintOverlay() {
  const [m, setM] = useState(null);   // { id, step }
  const fr = useRef(null);
  useEffect(() => {
    const open = (e) => { const d = e.detail || {}; window.__ssMaintStep = d.step || 1; window.__ssMaintId = d.id; setM({ id: d.id, step: d.step || 1 }); };
    const go = (e) => { const s = (e.detail && e.detail.step) || 1; window.__ssMaintStep = s; try { fr.current && fr.current.contentWindow.postMessage({ type: 'maint-goto', step: s }, location.origin); } catch (x) { /* ignore */ } };
    const zoom = async (e) => {   // asks the player again and again (it may still be loading) until it says the camera arrived, then tells Sina
      const el = String((e.detail && e.detail.element) || ''); let done = false;
      const on = (m) => { if (m.origin === location.origin && m.data && m.data.type === 'maint-zoom-done' && String(m.data.element) === el) done = true; };
      window.addEventListener('message', on);
      for (let i = 0; i < 45 && !done; i++) { try { fr.current && fr.current.contentWindow.postMessage({ type: 'maint-zoom', element: el }, location.origin); } catch (x) { /* ignore */ } await new Promise((r) => setTimeout(r, 1500)); }
      window.removeEventListener('message', on);
      window.dispatchEvent(new CustomEvent('ss-maint-zoom-done', { detail: { element: el, ok: done } }));
    };
    const view = (e) => { const d = e.detail || {}; const send = () => { try { fr.current && fr.current.contentWindow.postMessage({ type: 'maint-view', view: d.view }, location.origin); } catch (x) { /* ignore */ } }; if (window.__ssMaintId === d.id && fr.current) { go({ detail: { step: d.step } }); setTimeout(send, 600); } else { open({ detail: { id: d.id, step: d.step } }); setTimeout(send, 2500); } };
    const close = () => { window.__ssMaintId = ''; window.__ssMaintStep = 0; setM(null); };
    const msg = (e) => { if (e.origin === location.origin && e.data && e.data.type === 'maint-step') window.__ssMaintStep = e.data.step; };
    window.addEventListener('ss-maint-open', open); window.addEventListener('ss-maint-goto', go); window.addEventListener('ss-maint-close', close); window.addEventListener('ss-maint-zoom', zoom); window.addEventListener('ss-maint-view', view); window.addEventListener('message', msg);
    return () => { window.removeEventListener('ss-maint-open', open); window.removeEventListener('ss-maint-goto', go); window.removeEventListener('ss-maint-close', close); window.removeEventListener('ss-maint-zoom', zoom); window.removeEventListener('ss-maint-view', view); window.removeEventListener('message', msg); };
  }, []);
  if (!m) return null;
  return (
    <div role="dialog" aria-label="Maintenance" style={{ position: 'fixed', left: 8, right: 8, top: 8, bottom: 8, zIndex: 2000, background: '#fff', borderRadius: 14, boxShadow: '0 8px 40px rgba(0,0,0,.35)', display: 'flex', flexDirection: 'column', overflow: 'hidden', maxWidth: 900, margin: '0 auto' }}>
      <button type="button" aria-label="Close" onClick={() => window.dispatchEvent(new Event('ss-maint-close'))} style={{ position: 'absolute', top: 8, right: 8, zIndex: 1, width: 40, height: 40, borderRadius: '50%', border: '1px solid #cfd8dc', background: '#fff', fontSize: 20, cursor: 'pointer' }}>×</button>
      <iframe ref={fr} key={m.id} title="Maintenance" src={'/maint/frame?id=' + encodeURIComponent(m.id) + '&step=' + m.step} style={{ flex: 1, border: 0, width: '100%' }} allow="autoplay; fullscreen" />
    </div>
  );
}
