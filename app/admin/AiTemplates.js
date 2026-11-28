'use client';
import { useEffect, useState } from 'react';

// Admin > AI > Templates: ready-made templates for Issues, Activities and Orientation, each with checklists.
// Only the template list is stored (settings key "aitemplates"). Nothing else on the site reads it yet.
const GROUPS = [['issues', 'Issues', 'Pipe leak'], ['activities', 'Activities', 'Daily check'], ['orientation', 'Orientation', 'First day']];
const BOX = { border: '1px solid #e6eaed', borderRadius: 12, background: '#fff', marginBottom: 8, overflow: 'hidden' };
const HD = { display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '11px 12px', border: 0, background: 'none', font: 'inherit', fontSize: 15, fontWeight: 600, color: '#16262e', cursor: 'pointer', textAlign: 'left' };
const IN = { width: '100%', boxSizing: 'border-box', padding: 8, fontSize: 14, border: '1px solid #d5dce0', borderRadius: 8, font: 'inherit' };
const pill = { font: 'inherit', fontSize: 13, padding: '5px 12px', borderRadius: 999, border: '1px solid #d5dce0', background: '#fff', color: '#16262e', cursor: 'pointer' };
const Chev = ({ o }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7a8a92" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginLeft: 'auto', transform: o ? 'rotate(180deg)' : 'none', flex: 'none' }} aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;

export default function AiTemplates() {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState({});
  const [msg, setMsg] = useState('');
  const [dirty, setDirty] = useState(false);
  useEffect(() => { fetch('/api/admin/ai-templates', { cache: 'no-store' }).then((r) => r.json()).then(setD).catch(() => setMsg('Could not load')); }, []);
  const tog = (k) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const upd = (g, id, f) => { setD((x) => ({ ...x, [g]: x[g].map((t) => (t.id === id ? f(t) : t)) })); setDirty(true); };
  const add = (g, ex) => { const id = 't' + Date.now().toString(36); setD((x) => { const a = x[g].filter((t) => t.id !== 'other'); const o = x[g].filter((t) => t.id === 'other'); return { ...x, [g]: [...a, { id, name: '', body: '', priority: 'noncritical', checklists: [] }, ...o] }; }); setOpen((o) => ({ ...o, [id]: true })); setDirty(true); };
  const del = (g, id) => { if (!window.confirm('Delete this template?')) return; setD((x) => ({ ...x, [g]: x[g].filter((t) => t.id !== id) })); setDirty(true); };
  const save = async () => {
    setMsg('Saving…');
    const r = await fetch('/api/admin/ai-templates', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) });
    if (r.ok) { setD(await r.json()); setDirty(false); setMsg('Saved'); } else setMsg('Failed');
    setTimeout(() => setMsg(''), 1600);
  };
  if (!d) return <p className="muted" style={{ fontSize: 13 }}>{msg || 'Loading…'}</p>;
  return (
    <div>
      {GROUPS.map(([g, label, ph]) => (
        <div key={g} style={BOX}>
          <button type="button" style={HD} onClick={() => tog(g)}>{label}<span style={{ fontSize: 12, fontWeight: 400, color: '#7a8a92', marginLeft: 8 }}>{d[g].length} template{d[g].length === 1 ? '' : 's'}</span><Chev o={!!open[g]} /></button>
          {open[g] && (
            <div style={{ padding: '0 12px 12px' }}>
              {d[g].length === 0 && <div style={{ fontSize: 13.5, color: '#7a8a92', padding: '6px 0' }}>No templates yet.</div>}
              {d[g].map((t) => (
                <div key={t.id} style={{ borderTop: '1px solid #eef1f3' }}>
                  <button type="button" style={{ ...HD, fontWeight: 500, fontSize: 14.5, padding: '9px 0' }} onClick={() => tog(t.id)}>{t.name || 'New template'}{t.fixed && <span style={{ fontSize: 11.5, fontWeight: 400, color: '#7a8a92' }}>always there</span>}<Chev o={!!open[t.id]} /></button>
                  {open[t.id] && (
                    <div style={{ paddingBottom: 10 }}>
                      {!t.fixed && <input style={{ ...IN, marginBottom: 6 }} value={t.name} placeholder={'Name, e.g. ' + ph} maxLength={80} onChange={(e) => upd(g, t.id, (x) => ({ ...x, name: e.target.value }))} />}
                      <textarea style={{ ...IN, resize: 'vertical' }} rows={3} value={t.body} placeholder="Ready text the AI uses for this template" maxLength={1500} onChange={(e) => upd(g, t.id, (x) => ({ ...x, body: e.target.value }))} />
                      {g === 'issues' && (
                        <div style={{ display: 'flex', gap: 6, margin: '6px 0' }}>
                          {['noncritical', 'critical'].map((k) => <button key={k} type="button" onClick={() => upd(g, t.id, (x) => ({ ...x, priority: k }))} style={{ ...pill, ...(t.priority === k ? { background: k === 'critical' ? '#c0392b' : '#e8710a', borderColor: 'transparent', color: '#fff' } : {}) }}>{k === 'critical' ? 'Critical' : 'Non-critical'}</button>)}
                        </div>
                      )}
                      <div style={{ fontSize: 12.5, fontWeight: 600, margin: '8px 0 4px', color: '#52626a' }}>Checklists</div>
                      {t.checklists.map((c, ci) => (
                        <div key={ci} style={{ border: '1px solid #e6eaed', borderRadius: 10, padding: 8, marginBottom: 6 }}>
                          <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                            <input style={IN} value={c.name} placeholder="Checklist name" maxLength={80} onChange={(e) => upd(g, t.id, (x) => ({ ...x, checklists: x.checklists.map((y, i) => (i === ci ? { ...y, name: e.target.value } : y)) }))} />
                            <button type="button" aria-label="Remove checklist" style={pill} onClick={() => upd(g, t.id, (x) => ({ ...x, checklists: x.checklists.filter((_, i) => i !== ci) }))}>✕</button>
                          </div>
                          <textarea style={{ ...IN, resize: 'vertical' }} rows={3} value={c.items.join('\n')} placeholder={'One item per line'} onChange={(e) => upd(g, t.id, (x) => ({ ...x, checklists: x.checklists.map((y, i) => (i === ci ? { ...y, items: e.target.value.split('\n') } : y)) }))} />
                        </div>
                      ))}
                      <button type="button" style={{ ...pill, color: '#1a73e8' }} onClick={() => upd(g, t.id, (x) => ({ ...x, checklists: [...x.checklists, { name: '', items: [] }] }))}>+ Add checklist</button>
                      {!t.fixed && <button type="button" style={{ ...pill, marginLeft: 8, color: '#b00020' }} onClick={() => del(g, t.id)}>Delete template</button>}
                    </div>
                  )}
                </div>
              ))}
              <button type="button" style={{ ...pill, marginTop: 8 }} onClick={() => add(g, ph)}>+ New template</button>
            </div>
          )}
        </div>
      ))}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
        <button type="button" onClick={save} disabled={!dirty} style={{ ...pill, background: dirty ? '#16262e' : '#e6eaed', color: dirty ? '#fff' : '#7a8a92', border: 0 }}>Save templates</button>
        {msg && <b style={{ fontSize: 12.5, color: msg === 'Failed' || msg.startsWith('Could') ? '#b00020' : '#2e7d32' }}>{msg}</b>}
      </div>
    </div>
  );
}
