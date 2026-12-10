'use client';
import { useEffect, useState } from 'react';
import Viewer3D from '../Viewer3D';

// Admin tab "Model library": every project's 3D model in one place. Open = shows it here; Temp tab = opens it in its own browser tab.
const fmt = (s) => { try { return s ? new Date(s).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''; } catch { return ''; } };
export default function ModelLibrary() {
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [sel, setSel] = useState('');
  const [projs, setProjs] = useState([]);
  const [items, setItems] = useState([]);
  const [pick, setPick] = useState({});
  const [msg, setMsg] = useState('');
  const load = () => fetch('/api/admin/models', { cache: 'no-store' }).then((r) => r.json()).then((j) => { setList(j.models || []); setProjs(j.projects || []); setItems(j.items || []); }).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  const cur = (m) => (pick[m.job] !== undefined ? pick[m.job] : m.assign ? (m.assign.kind === 'maint' ? 'm:' + m.assign.id : m.assign.kind === 'project' ? 'p:' + m.assign.project : '') : '');
  const save = async (m) => {
    const v = cur(m); setMsg('');
    const body = v.startsWith('m:') ? { job: m.job, to: 'maint', id: v.slice(2) } : v.startsWith('p:') ? { job: m.job, to: 'project', project: v.slice(2) } : { job: m.job, to: 'none' };
    const r = await fetch('/api/admin/models', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? (j.address ? 'Saved. Model is now ' + j.address : 'Saved') : (j.error || 'Could not save'));
    if (r.ok) { setPick((x) => { const y = { ...x }; delete y[m.job]; return y; }); load(); }
  };
  const shown = (list || []).filter((m) => (kind === 'all' || (kind === 'lib' ? m.library : !m.library)) && (!q || (m.job + ' ' + (m.title || '')).toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      {sel ? (
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}><b>{sel}</b><button type="button" className="ph-btn" onClick={() => setSel('')}>Close</button></div>
          <Viewer3D key={sel} job={sel} />
        </div>
      ) : null}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a model or job number" style={{ flex: 1, minWidth: 180 }} />
        <select value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">All models</option><option value="proj">Projects</option><option value="lib">Library items</option></select>
        <button type="button" className="ph-btn" onClick={load}>Refresh</button>
      </div>
      {msg ? <p className="muted" style={{ margin: '0 0 8px' }}>{msg}</p> : null}
      {list === null ? <p className="muted">Loading…</p> : shown.length === 0 ? <p className="muted">No models yet. Publish one from Revit (Schedule Sync {'›'} Publish 3D).</p> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 10 }}>
          {shown.map((m) => (
            <div key={m.job} className="card" style={{ padding: 12 }}>
              <div style={{ fontWeight: 600, fontSize: 15, wordBreak: 'break-word' }}>{m.job}</div>
              <div className="muted" style={{ fontSize: 12, margin: '3px 0 8px' }}>{m.library ? 'Library' : 'Project'}{m.title ? ' · ' + m.title : ''}{m.has ? ' · published ' + fmt(m.at) : ' · waiting for Revit'}</div>
              <select value={cur(m)} onChange={(e) => setPick((x) => ({ ...x, [m.job]: e.target.value }))} style={{ width: '100%', marginBottom: 6 }}>
                <option value="">Not assigned</option>
                {items.length > 0 && <optgroup label="Maintenance item">{items.map((it) => <option key={it.id} value={'m:' + it.id}>{it.name}</option>)}</optgroup>}
                {projs.filter((p) => p !== m.job).length > 0 && <optgroup label="Project">{projs.filter((p) => p !== m.job).map((p) => <option key={p} value={'p:' + p}>{p}</option>)}</optgroup>}
              </select>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="ph-btn" onClick={() => save(m)}>Save</button>
                <button type="button" className="ph-btn" disabled={!m.has} onClick={() => { setSel(m.job); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Open</button>
                <a className="ph-btn" style={{ pointerEvents: m.has ? 'auto' : 'none', opacity: m.has ? 1 : 0.45, textDecoration: 'none' }} href={'/models/view?job=' + encodeURIComponent(m.job)} target="_blank" rel="noreferrer">Temp tab</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
