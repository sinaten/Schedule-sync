'use client';
import { useEffect, useState } from 'react';

// Admin > Tracking IDs: how an issue card number looks, e.g. MR-ISS-0012. Only the label changes; every card keeps its own running number, so a new format re-labels all cards at once.
const field = { padding: '5px 8px', fontSize: 13, borderRadius: 8, border: '1px solid #d5dce0', background: '#fff', boxSizing: 'border-box' };
export default function IssueFormat() {
  const [f, setF] = useState(null);
  const [parts, setParts] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [job, setJob] = useState('');
  const [sample, setSample] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    fetch('/api/admin/issue-format', { cache: 'no-store' }).then((r) => r.json()).then((j) => { setF(j.format); setParts(j.parts || []); }).catch(() => setMsg('Could not load'));
    fetch('/api/admin/jobs', { cache: 'no-store' }).then((r) => r.json()).then((j) => { const l = (j.jobs || []).map((x) => x.job); setJobs(l); if (l[0]) setJob(l[0]); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!f) return;
    fetch('/api/admin/issue-format?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => {
      setSample(j.sample || '');
    }).catch(() => {});
  }, [job, !!f]);
  if (!f) return <p className="muted" style={{ fontSize: 13 }}>{msg || 'Loading…'}</p>;
  const name = (k) => (parts.find((p) => p.k === k) || {}).n || k;
  const move = (i, d) => { const s = f.segs.slice(); const j = i + d; if (j < 0 || j >= s.length) return; [s[i], s[j]] = [s[j], s[i]]; setF({ ...f, segs: s }); };
  async function save() {
    setMsg('Saving…');
    const r = await fetch('/api/admin/issue-format', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ format: f, job }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setF(j.format); setSample(j.sample || ''); setMsg('Saved. All issue cards now use it.'); setTimeout(() => setMsg(''), 2500); } else setMsg(j.error || 'Failed');
  }
  return (
    <div style={{ borderTop: '1px solid #e6eaed', padding: '10px 14px', background: '#fff' }}>
      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>Issue card number</div>
      <div style={{ fontSize: 12, color: '#8a979d', marginBottom: 6 }}>The project code comes from the project name (Mechanical Room = MR). To choose it yourself, add a line like <code>Mechanical Room=MECH</code> to the short codes below.</div>
      <div style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{sample || '…'} <span style={{ fontSize: 11, fontWeight: 400, color: '#8a979d' }}>(saved format, card 12)</span></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#45565e', flexWrap: 'wrap', marginBottom: 8 }}>
        <span>for project</span>
        <select value={job} onChange={(e) => setJob(e.target.value)} style={{ ...field, maxWidth: 200 }}>{jobs.map((j) => <option key={j} value={j}>{j}</option>)}</select>
        <span>separator</span>
        <input value={f.sep} maxLength={3} onChange={(e) => setF({ ...f, sep: e.target.value })} style={{ ...field, width: 44, textAlign: 'center' }} />
        <span>digits</span>
        <input type="number" min={1} max={8} value={f.pad} onChange={(e) => setF({ ...f, pad: Number(e.target.value) || 4 })} style={{ ...field, width: 56 }} />
      </div>
      {f.segs.map((s, i) => (
        <div key={s.k} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0', borderTop: '1px solid #eef1f3', fontSize: 13 }}>
          <span style={{ width: 18, color: '#8a979d' }}>{i + 1}</span>
          <input type="checkbox" checked={s.on} onChange={(e) => setF({ ...f, segs: f.segs.map((x) => (x.k === s.k ? { ...x, on: e.target.checked } : x)) })} aria-label={'Use ' + name(s.k)} />
          <span style={{ flex: 1 }}>{name(s.k)}</span>
          <button type="button" onClick={() => move(i, -1)} aria-label="Move up" style={{ ...field, cursor: 'pointer' }}>{'↑'}</button>
          <button type="button" onClick={() => move(i, 1)} aria-label="Move down" style={{ ...field, cursor: 'pointer' }}>{'↓'}</button>
        </div>
      ))}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
        <button type="button" onClick={save} style={{ border: 0, borderRadius: 10, padding: '8px 16px', background: '#0e7c86', color: '#fff', font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Save issue number format</button>
        <span style={{ fontSize: 13, color: '#45565e' }}>{msg}</span>
      </div>
    </div>
  );
}
