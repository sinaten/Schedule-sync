'use client';
import { useEffect, useRef, useState } from 'react';
import IssuePanel from './IssuePanel';

// The AI tab: a clean "new issue" page. The part number comes from the last Copy in the 3D model (no pasting).
// Save makes the real issue (same routes as the Inspection tab); then the real issue card opens below it with its number, photos and videos (QR flow), chat and status.
const PR = { critical: '#c0392b', noncritical: '#e8710a' };
const J = { 'content-type': 'application/json' };
export default function AiIssue({ job }) {
  const [text, setText] = useState('');
  const [pr, setPr] = useState('noncritical');
  const [el, setEl] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [made, setMade] = useState('');
  const [cam, setCam] = useState(false);
  const [me, setMe] = useState('');
  const [tok, setTok] = useState({ no: 0, card: '' });
  const [reg, setReg] = useState(false);
  const [now] = useState(() => new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }));
  const reserve = () => fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, action: 'reserve' }) }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.no) setTok({ no: j.no, card: j.card }); }).catch(() => {});
  useEffect(() => { if (job) reserve(); }, [job]);
  useEffect(() => { fetch('/api/guide', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.name) setMe(j.name); }).catch(() => {}); }, []);
  useEffect(() => {
    try { if (window.__ssLastCopy) setEl(String(window.__ssLastCopy)); } catch (e) { /* ignore */ }
    const c = (e) => { if (e.detail) setEl(String(e.detail)); setTimeout(() => { try { const sh = document.querySelector('.v3-wrap.with-sheet .v3-sheet'); if (sh) sh.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (x) { /* ignore */ } }, 500); };
    const f = (e) => { const d = e.detail || {}; if (typeof d.text === 'string') setText(d.text); if (d.priority === 'critical' || d.priority === 'noncritical') setPr(d.priority); if (d.element) setEl(String(d.element)); setMsg(''); setMade(''); };
    const sv = (e) => { const cb = e.detail && e.detail.cb; saveRef.current(false).then((x) => { if (cb) cb(x); }); };
    const msg = (e) => { if (e.origin !== location.origin) return; const t = e.data && e.data.ssCopied; if (t) { try { window.__ssLastCopy = String(t); } catch (x) { /* ignore */ } c({ detail: String(t) }); } };
    window.addEventListener('message', msg);
    window.addEventListener('ss-copied', c); window.addEventListener('ss-ai-fill', f); window.addEventListener('ss-ai-save', sv);
    return () => { window.removeEventListener('message', msg); window.removeEventListener('ss-copied', c); window.removeEventListener('ss-ai-fill', f); window.removeEventListener('ss-ai-save', sv); };
  }, []);
  const saveRef = useRef(async () => ({ ok: false }));
  const ok = text.trim().length > 0 && !busy;
  const save = async (withCam) => {
    if (!ok) return { ok: false, error: text.trim() ? 'Busy' : 'The card has no text yet' };
    setBusy(true); setMsg('');
    try {
      let id = '';
      const e0 = el.trim();
      if (/^\d+$/.test(e0)) {
        const r = await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, element: e0, description: text, draft: true, token: tok.no }) });
        if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Could not save'); }
        id = e0;
      } else {
        const r = await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, action: 'create', description: text, priority: pr, draft: true, token: tok.no }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.element) throw new Error(j.error || 'Could not save');
        id = j.element;
      }
      await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, element: id, action: 'priority', priority: pr }) }).catch(() => {});
      setCam(!!withCam);
      setReg(false);
      setMade(id);
      setBusy(false);
      return { ok: true, element: id };
    } catch (e) { setMsg(String((e && e.message) || 'Could not save')); setBusy(false); return { ok: false, error: String((e && e.message) || 'Could not save') }; }
  };
  saveRef.current = save;
  const again = () => { setMade(''); setText(''); setPr('noncritical'); setMsg(''); setReg(false); reserve(); };
  const toggleReg = async (v) => {
    setReg(v);
    try {
      const r = await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, element: made, action: 'register', value: v }) });
      if (!r.ok) throw new Error('x');
      window.dispatchEvent(new CustomEvent('ss-issues-changed'));
    } catch (e) { setReg(!v); setMsg('Could not change Registered'); }
  };
  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '12px 16px 120px' }}>
      {!made && (
        <div style={{ border: '1px solid #e7e3d8', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', background: '#f7f5ef', flexWrap: 'wrap' }}>
            <b style={{ fontSize: 14 }}>{tok.card || 'ISS-new'}</b>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#c0392b' }}>OPEN</span>
            {['critical', 'noncritical'].map((k) => (
              <button key={k} type="button" onClick={() => setPr(k)} style={{ border: '1.5px solid ' + (pr === k ? (k === 'critical' ? '#c0392b' : '#e0b422') : '#e0dccf'), background: pr === k ? (k === 'critical' ? '#c0392b' : '#e0b422') : '#fff', color: pr === k ? '#fff' : '#141413', borderRadius: 14, padding: '3px 11px', font: 'inherit', fontSize: 11.5, fontWeight: 700, letterSpacing: 0.3, cursor: 'pointer' }}>{k === 'critical' ? 'CRITICAL' : 'NON-CRITICAL'}</button>
            ))}
          </div>
          <div style={{ background: '#fbeedb', borderTop: '3px solid #e8710a', padding: '10px 12px' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: 0.4, color: '#8a8576', marginBottom: 5 }}>ISSUE</div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={5000} placeholder="What is the issue?" style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #e0dccf', borderRadius: 10, padding: 10, font: 'inherit', fontSize: 15, resize: 'vertical', background: '#fff' }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px', marginTop: 10, fontSize: 13.5, alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: 0.4, color: '#8a8576' }}>ELEMENT</span>
              <input value={el} onChange={(e) => setEl(e.target.value.replace(/[^\d]/g, '').slice(0, 12))} inputMode="numeric" placeholder="tap a part in the model, then Copy" style={{ border: '1px solid #e0dccf', borderRadius: 8, padding: '5px 8px', font: 'inherit', fontSize: 14, background: '#fff', minWidth: 0 }} />
              {el && <span style={{ gridColumn: '1 / -1', fontSize: 12.5, color: '#8a5a12', background: '#fff3d6', borderRadius: 8, padding: '5px 8px' }}>Next: tick this element{'\u2019'}s status in the parameter list under the model (Issue section).</span>}
              <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: 0.4, color: '#8a8576' }}>CREATED BY</span><span>{me || '\u2026'}</span>
              <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: 0.4, color: '#8a8576' }}>IDENTIFIED ON</span><span>{now}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, padding: '10px 12px', background: '#fbeedb', flexWrap: 'wrap' }}>
            <button type="button" disabled={!ok} onClick={() => save(true)} style={{ border: '1px solid #d9d5c8', background: '#fff', borderRadius: 18, padding: '8px 14px', font: 'inherit', fontSize: 14, cursor: ok ? 'pointer' : 'default', opacity: ok ? 1 : 0.6 }}>{'\ud83d\udcf7'} Add photos and videos</button>
            <button type="button" disabled={!ok} onClick={() => save(false)} style={{ border: '1px solid #d9d5c8', background: '#fff', borderRadius: 18, padding: '8px 14px', font: 'inherit', fontSize: 14, cursor: ok ? 'pointer' : 'default', opacity: ok ? 1 : 0.6 }}>{'\ud83d\udcce'} Add file</button>
          </div>
          <div style={{ display: 'flex', gap: 16, padding: '8px 12px', fontSize: 13, color: '#9a9686', borderTop: '1px solid #efece3' }}><span>Comments 0</span><span>Files 0</span><span>Gallery 0</span></div>
          <div style={{ padding: '10px 12px 12px', borderTop: '1px solid #efece3' }}>
            <button type="button" onClick={() => save(false)} disabled={!ok} style={{ width: '100%', border: 0, borderRadius: 10, padding: '11px 0', background: ok ? 'linear-gradient(135deg,#7F5AF0,#3B82F6)' : '#d9d6cb', color: '#fff', font: 'inherit', fontSize: 15, fontWeight: 600, cursor: ok ? 'pointer' : 'default' }}>{busy ? 'Saving\u2026' : 'Save'}</button>
            <div style={{ fontSize: 12, color: '#8a8576', marginTop: 6 }}>Photos, videos and files are added right after the issue is saved.</div>
            {msg && <div style={{ marginTop: 8, fontSize: 13.5, color: '#c0392b' }}>{msg}</div>}
          </div>
        </div>
      )}
      {made && (
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', marginBottom: 10, background: reg ? '#e6f4ea' : '#fff', border: '1.5px solid ' + (reg ? '#2e8b57' : '#e0b422'), borderRadius: 12, fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>
            <input type="checkbox" checked={reg} onChange={(e) => toggleReg(e.target.checked)} style={{ width: 22, height: 22 }} />
            <span>Registered</span>
            <span style={{ fontWeight: 400, fontSize: 12.5, color: '#6b6757' }}>{reg ? 'Shown in Inspection' : 'Tick to send it to Inspection'}</span>
          </label>
          {msg && <div style={{ marginBottom: 8, fontSize: 13.5, color: '#c0392b' }}>{msg}</div>}
          <IssuePanel key={made + (cam ? 'c' : '')} job={job} element={made} autoCam={cam} onMsg={() => {}} />
          <button type="button" onClick={again} style={{ width: '100%', marginTop: 12, border: '1.5px solid #cdbff7', borderRadius: 10, padding: '10px 0', background: '#fff', color: '#5b3fd0', font: 'inherit', fontSize: 14.5, fontWeight: 600, cursor: 'pointer' }}>New issue</button>
        </div>
      )}
    </div>
  );
}
