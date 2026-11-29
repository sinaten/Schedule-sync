'use client';
import { useEffect, useState } from 'react';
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
  useEffect(() => {
    try { if (window.__ssLastCopy) setEl(String(window.__ssLastCopy)); } catch (e) { /* ignore */ }
    const c = (e) => { if (e.detail) setEl(String(e.detail)); };
    const f = (e) => { const d = e.detail || {}; if (typeof d.text === 'string') setText(d.text); setPr(d.priority === 'critical' ? 'critical' : 'noncritical'); setMsg(''); setMade(''); };
    window.addEventListener('ss-copied', c); window.addEventListener('ss-ai-fill', f);
    return () => { window.removeEventListener('ss-copied', c); window.removeEventListener('ss-ai-fill', f); };
  }, []);
  const ok = text.trim().length > 0 && !busy;
  const save = async () => {
    if (!ok) return;
    setBusy(true); setMsg('');
    try {
      let id = '';
      const e0 = el.trim();
      if (/^\d+$/.test(e0)) {
        const r = await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, element: e0, description: text }) });
        if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Could not save'); }
        id = e0;
      } else {
        const r = await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, action: 'create', description: text, priority: pr }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.element) throw new Error(j.error || 'Could not save');
        id = j.element;
      }
      await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, element: id, action: 'priority', priority: pr }) }).catch(() => {});
      setMade(id);
    } catch (e) { setMsg(String((e && e.message) || 'Could not save')); }
    setBusy(false);
  };
  const again = () => { setMade(''); setText(''); setPr('noncritical'); setMsg(''); };
  return (
    <div style={{ maxWidth: 560, margin: '0 auto', padding: '12px 16px 120px' }}>
      {!made && (
        <div style={{ border: '1.5px solid #cdbff7', borderRadius: 14, background: '#fff', padding: 14 }}>
          <div style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 10, background: 'linear-gradient(90deg,#7F5AF0,#3B82F6)', WebkitBackgroundClip: 'text', color: 'transparent', display: 'inline-block' }}>New issue</div>
          <label style={{ display: 'block', fontSize: 12, color: '#8a8576', marginBottom: 4 }}>Element number {el ? '(from Copy)' : '(tap a part in the model, then Copy)'}</label>
          <input value={el} onChange={(e) => setEl(e.target.value.replace(/[^\d]/g, '').slice(0, 12))} inputMode="numeric" placeholder="none" style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #e0dccf', borderRadius: 10, padding: '8px 10px', font: 'inherit', fontSize: 15, marginBottom: 10 }} />
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} maxLength={5000} placeholder="What is the issue?" style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #e0dccf', borderRadius: 10, padding: 10, font: 'inherit', fontSize: 15, resize: 'vertical' }} />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            {['critical', 'noncritical'].map((k) => (
              <button key={k} type="button" onClick={() => setPr(k)} style={{ flex: 1, border: '1.5px solid ' + (pr === k ? PR[k] : '#e0dccf'), background: pr === k ? PR[k] : '#fff', color: pr === k ? '#fff' : '#555', borderRadius: 10, padding: '8px 0', font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>{k === 'critical' ? 'Critical' : 'Non-critical'}</button>
            ))}
          </div>
          <button type="button" onClick={save} disabled={!ok} style={{ width: '100%', marginTop: 12, border: 0, borderRadius: 10, padding: '11px 0', background: ok ? 'linear-gradient(135deg,#7F5AF0,#3B82F6)' : '#d9d6cb', color: '#fff', font: 'inherit', fontSize: 15, fontWeight: 600, cursor: ok ? 'pointer' : 'default' }}>{busy ? 'Saving\u2026' : 'Save'}</button>
          {msg && <div style={{ marginTop: 10, fontSize: 13.5, color: '#c0392b' }}>{msg}</div>}
        </div>
      )}
      {made && (
        <div>
          <IssuePanel key={made} job={job} element={made} onMsg={() => {}} />
          <button type="button" onClick={again} style={{ width: '100%', marginTop: 12, border: '1.5px solid #cdbff7', borderRadius: 10, padding: '10px 0', background: '#fff', color: '#5b3fd0', font: 'inherit', fontSize: 14.5, fontWeight: 600, cursor: 'pointer' }}>New issue</button>
        </div>
      )}
    </div>
  );
}
