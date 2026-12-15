'use client';
import { useEffect, useRef, useState } from 'react';
import Viewer3D from '../../Viewer3D';
import { linkNums, useModelIds } from '../../ElemLinks';
import { pickLang } from '../../../lib/steplang';
import { anOf, normPairs, lastViewOf } from '../../../lib/elemtag';

function withEls(s, key, onPop) {   // (EL 123456) becomes a blue link that zooms on that element; other numbers stay as before
  const out = []; let last = 0, m, k = 0; const re = /\(EL\s*(\d{1,9})\)/gi; const str = normPairs(s).replace(/\(AN\s*\d+\)\s*/gi, '');
  while ((m = re.exec(str))) {
    if (m.index > last) out.push(<span key={key + 's' + k++}>{linkNums(str.slice(last, m.index), key + 'l' + k)}</span>);
    const n = m[1];
    out.push(<button key={key + 'e' + k++} type="button" title={'Show element ' + n} onClick={() => onPop(n)} style={{ display: 'inline', border: 0, background: 'none', padding: 0, margin: 0, font: 'inherit', color: '#1a6fd4', textDecoration: 'underline', cursor: 'pointer' }}>{'EL ' + n}</button>);
    last = m.index + m[0].length;
  }
  if (last < str.length) out.push(<span key={key + 's' + k++}>{linkNums(str.slice(last), key + 'l' + k)}</span>);
  return out;
}

// The Maintenance player. It lives in its own small page (shown in a window by Sina) so its 3D model never clashes with the project's own model.
// Sina (the parent page) sends { type: 'maint-goto', step } and gets { type: 'maint-step', step } back when the person taps Back / Next.
export default function Frame({ id, start }) {
  useModelIds();
  const [item, setItem] = useState(null);
  const [step, setStep] = useState(start);
  const [ti, setTi] = useState(0);
  const [err, setErr] = useState('');
  useEffect(() => { document.body.classList.add('maint-frame'); return () => document.body.classList.remove('maint-frame'); }, []);
  useEffect(() => { fetch('/api/maint/play?id=' + encodeURIComponent(id), { cache: 'no-store' }).then((r) => r.json()).then((j) => (j.item ? setItem(j.item) : setErr(j.error || 'Not found'))).catch(() => setErr('Could not load')); }, [id]);
  useEffect(() => { const f = (e) => { const d = e.data; if (d && d.type === 'maint-zoom') return; if (d && d.type === 'maint-goto') { setStep(Math.max(1, parseInt(d.step, 10) || 1)); setTi(0); } }; window.addEventListener('message', f); return () => window.removeEventListener('message', f); }, []);
  const n = item ? item.steps.length : 0;
  const cur = item && item.steps[Math.min(step, n) - 1];
  const t = cur && cur.targets[Math.min(ti, cur.targets.length - 1)];
  const go = (k) => { const s = Math.max(1, Math.min(n, k)); setStep(s); setTi(0); try { window.parent.postMessage({ type: 'maint-step', step: s }, location.origin); } catch (e) { /* ignore */ } };
  // an angle: ask the model to go to it (the model needs a moment to load, so it is asked a few times; harmless if repeated)
  useEffect(() => {
    if (!t || t.kind !== 'angle') return undefined;
    const fire = () => window.dispatchEvent(new CustomEvent('ss-goto-view', { detail: { id: t.view } }));
    const ids = [1500, 3500, 6000, 9000].map((ms) => setTimeout(fire, ms)); fire();
    return () => ids.forEach(clearTimeout);
  }, [t && t.kind, t && t.job, t && t.view]);
  // slow turn around the model while the step is explained (setting of that model's AI explanation card; on by default)
  useEffect(() => {
    const a = item && cur && item.ai && item.ai[String(cur.model)];
    const want = t && (t.kind === 'model' || t.kind === 'angle') && !(a && a.orbit === false);
    window.__ssElApproach = false; const id = setTimeout(() => { if (window.__ssElApproach) return; window.dispatchEvent(new CustomEvent('ss-orbit', { detail: { on: !!want, speed: (a && a.speed) || 3 } })); }, want ? 3500 : 0);
    return () => { clearTimeout(id); window.dispatchEvent(new CustomEvent('ss-orbit', { detail: { on: false } })); };
  }, [item, step, t && t.kind, t && t.job]);
  // a blue element link (or Sina reaching it): the main model goes to the saved view written before it "(AN n)" (if any), the element turns red, and the camera approaches it the way that view says: fixed / rotating / zoom in / zoom out (else the model's default)
  const marked = useRef(null);
  const clearMark = () => { try { const v = window.NOP_VIEWER; if (v && marked.current != null) { v.clearThemingColors(v.model); v.impl.invalidate(true, true, true); } } catch (e) { /* ignore */ } marked.current = null; };
  const openPop = async (n) => {
    if (!t || (t.kind !== 'model' && t.kind !== 'angle')) return;
    const el = parseInt(n, 10), V = window.NOP_VIEWER, T = window.THREE; if (!V || !T || !window.__ssById) return;
    const dbid = window.__ssById[el]; if (!dbid) return;
    // the Fast question table decides: a row of this element with ticked views -> the LAST ticked view; a row with nothing ticked -> plain zoom; no row -> the last view written in the texts
    const row = ((item && item.fq) || []).find((r) => String(r.el) === String(el));
    let an = row ? (row.views.filter((v) => (row.on || []).includes(v)).slice(-1)[0] || '') : lastViewOf((item ? item.steps : []).map((x) => ({ texts: [x.say, ...Object.values(x.sayBy || {})] })), n);
    let view = null;
    if (an) { try { const j = await fetch('/api/camviews?job=' + encodeURIComponent(t.job), { cache: 'no-store' }).then((r) => r.json()); view = ((j && j.views) || []).find((x) => String(x.n) === String(an)) || null; } catch (e) { /* ignore */ } }
    const orbit = (on) => window.dispatchEvent(new CustomEvent('ss-orbit', { detail: { on, speed: 3 } }));
    orbit(false);
    try { if (window.__ssWalk) { window.__ssWalk = false; V.setActiveNavigationTool('orbit'); } } catch (e) { /* ignore */ }
    window.__ssElApproach = true;   // the slow turn around the whole model must not start while we are on an element
    if (view && window.__ssGoCam) await window.__ssGoCam({ cam: view.cam, view: view.view || '' });   // the saved view: the camera goes there and stays
    else if (window.__ssGoElement) window.__ssGoElement(String(el));   // no saved view written: simply go to the element
  };
  useEffect(() => { clearMark(); }, [step]);
  // test link in Admin > Fast question: open this view (its camera) on the model of this step
  const tRef = useRef(null); tRef.current = t;
  const showView = async (an) => {
    for (let k = 0; k < 40 && !(window.NOP_VIEWER && window.__ssById && window.__ssGoCam && tRef.current); k++) await new Promise((r) => setTimeout(r, 500));
    try { const j = await fetch('/api/camviews?job=' + encodeURIComponent(tRef.current.job), { cache: 'no-store' }).then((r) => r.json()); const v = ((j && j.views) || []).find((x) => String(x.n) === String(an)); window.dispatchEvent(new CustomEvent('ss-orbit', { detail: { on: false } })); window.__ssElApproach = true; if (v) await window.__ssGoCam({ cam: v.cam, view: v.view || '' }); } catch (e) { /* ignore */ }
  };
  useEffect(() => { const f = (e) => { const d = e.data; if (d && d.type === 'maint-view' && e.origin === location.origin) showView(String(d.view)); }; window.addEventListener('message', f); return () => window.removeEventListener('message', f); });
  // a zoom asked by Sina or by a click: wait until the model and its element numbers are ready (never dropped), go (view first, else the element), then tell the parent the camera arrived
  const popRef = useRef(null); popRef.current = openPop;
  const busyRef = useRef('');
  useEffect(() => {
    const f = async (e) => {
      const d = e.data; if (!d || d.type !== 'maint-zoom' || e.origin !== location.origin) return;
      const el = String(d.element); if (busyRef.current === el) return; busyRef.current = el;
      try {
        for (let k = 0; k < 80 && !(window.NOP_VIEWER && window.__ssById && window.__ssById[parseInt(el, 10)] && window.__ssGoCam && tRef.current); k++) await new Promise((r) => setTimeout(r, 500));
        await popRef.current(el);
        await new Promise((r) => setTimeout(r, 1300));   // the smooth glide of the camera
      } catch (x) { /* ignore */ }
      busyRef.current = '';
      try { window.parent.postMessage({ type: 'maint-zoom-done', element: el }, location.origin); } catch (x) { /* ignore */ }
    };
    window.addEventListener('message', f); return () => window.removeEventListener('message', f);
  }, []);
  if (err) return <div style={{ padding: 20 }}>{err}</div>;
  if (!item) return <div style={{ padding: 20 }}>Loading…</div>;
  return (
    <div style={{ padding: 8, background: '#fff', minHeight: '100vh' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <b>{item.name}</b><span style={{ color: '#6b7c85' }}>step {Math.min(step, n)} / {n}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button type="button" onClick={() => go(step - 1)} disabled={step <= 1}>Back</button>
          <button type="button" onClick={() => go(step + 1)} disabled={step >= n}>Next</button>
        </span>
      </div>
      {cur && cur.say && <div style={{ background: '#f4f6f7', borderRadius: 8, padding: '8px 10px', margin: '0 0 8px' }}>{withEls(cur.sayBy ? pickLang(cur.sayBy, (window.parent && window.parent.__ssSinaLang && window.parent.__ssSinaLang()) || String(navigator.language || 'en').slice(0, 2)).text : cur.say, 'say' + (cur.n || 0), openPop)}</div>}
      {cur && cur.targets.length > 1 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>{cur.targets.map((x, i) => <button key={i} type="button" onClick={() => setTi(i)} style={{ fontWeight: i === ti ? 700 : 400 }}>{x.label}</button>)}</div>}
      {t && (t.kind === 'media' || t.kind === 'still') ? (t.file ? <div key={t.url}><a href={t.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', margin: '0 0 6px', fontWeight: 600 }}>{'Open ' + t.label}</a>{t.pdf ? <iframe src={t.url} title={t.label} style={{ width: '100%', height: 420, border: 0, borderRadius: 8 }} /> : null}</div> : t.video ? <video key={t.url} src={t.url} controls autoPlay playsInline style={{ width: '100%', borderRadius: 8, background: '#000' }} /> : <img key={t.url} src={t.url} alt={t.label} style={{ width: '100%', borderRadius: 8 }} />)
        : t ? <Viewer3D key={t.job} job={t.job} hideSheet /> : <div style={{ color: '#6b7c85' }}>Nothing to show for this step.</div>}
    </div>
  );
}
