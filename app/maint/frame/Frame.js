'use client';
import { useEffect, useState } from 'react';
import Viewer3D from '../../Viewer3D';
import { linkNums, useModelIds } from '../../ElemLinks';
import { pickLang } from '../../../lib/steplang';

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
  useEffect(() => { const f = (e) => { const d = e.data; if (d && d.type === 'maint-goto') { setStep(Math.max(1, parseInt(d.step, 10) || 1)); setTi(0); } }; window.addEventListener('message', f); return () => window.removeEventListener('message', f); }, []);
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
    const id = setTimeout(() => window.dispatchEvent(new CustomEvent('ss-orbit', { detail: { on: !!want, speed: (a && a.speed) || 3 } })), want ? 3500 : 0);
    return () => { clearTimeout(id); window.dispatchEvent(new CustomEvent('ss-orbit', { detail: { on: false } })); };
  }, [item, step, t && t.kind, t && t.job]);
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
      {cur && cur.say && <div style={{ background: '#f4f6f7', borderRadius: 8, padding: '8px 10px', margin: '0 0 8px' }}>{linkNums(cur.sayBy ? pickLang(cur.sayBy, (window.parent && window.parent.__ssSinaLang && window.parent.__ssSinaLang()) || String(navigator.language || 'en').slice(0, 2)).text : cur.say, 'say' + (cur.n || 0))}</div>}
      {cur && cur.targets.length > 1 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>{cur.targets.map((x, i) => <button key={i} type="button" onClick={() => setTi(i)} style={{ fontWeight: i === ti ? 700 : 400 }}>{x.label}</button>)}</div>}
      {t && (t.kind === 'media' || t.kind === 'still') ? (t.file ? <div key={t.url}><a href={t.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', margin: '0 0 6px', fontWeight: 600 }}>{'Open ' + t.label}</a>{t.pdf ? <iframe src={t.url} title={t.label} style={{ width: '100%', height: 420, border: 0, borderRadius: 8 }} /> : null}</div> : t.video ? <video key={t.url} src={t.url} controls autoPlay playsInline style={{ width: '100%', borderRadius: 8, background: '#000' }} /> : <img key={t.url} src={t.url} alt={t.label} style={{ width: '100%', borderRadius: 8 }} />)
        : t ? <Viewer3D key={t.job} job={t.job} hideSheet /> : <div style={{ color: '#6b7c85' }}>Nothing to show for this step.</div>}
    </div>
  );
}
