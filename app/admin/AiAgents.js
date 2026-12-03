'use client';
import { useEffect, useState } from 'react';
import StepIcons from './StepIcons';
import LocationRules from './LocationRules';
import LabelReaderCard from './LabelReaderCard';
import InspectorCard from './InspectorCard';

// Admin > AI > Agents: agent types as accordions; each agent shows its job on the left and its control prompt (editable) on the right.
const FIELD = { width: '100%', boxSizing: 'border-box', border: '1px solid #d5dce0', borderRadius: 8, padding: 8, font: 'inherit', fontSize: 13, lineHeight: 1.5, background: '#fff' };
const LBL = { fontSize: 11, color: '#8a979d', letterSpacing: 0.3, margin: '0 0 4px' };
export default function AiAgents() {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState({ t1: true });
  const [msg, setMsg] = useState('');
  useEffect(() => { fetch('/api/admin/ai-agents', { cache: 'no-store' }).then((r) => r.json()).then((j) => setD(j.agents)).catch(() => setMsg('Could not load')); }, []);
  if (!d) return <p className="muted" style={{ fontSize: 13 }}>{msg || 'Loading…'}</p>;
  const upd = (ti, ai, patch) => setD({ types: d.types.map((t, i) => (i !== ti ? t : { ...t, agents: t.agents.map((a, k) => (k !== ai ? a : { ...a, ...patch })) })) });
  const add = (ti) => setD({ types: d.types.map((t, i) => (i !== ti ? t : { ...t, agents: [...t.agents, { id: 'a' + Math.random().toString(36).slice(2, 8), name: 'New agent', desc: '', prompt: '' }] })) });
  async function save() {
    setMsg('Saving…');
    const r = await fetch('/api/admin/ai-agents', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ agents: d }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setD(j.agents); setMsg('Saved'); setTimeout(() => setMsg(''), 1800); } else setMsg(j.error || 'Failed');
  }
  return (
    <div>
      {d.types.map((t, ti) => (
        <div key={t.id} style={{ border: '1px solid #e6eaed', borderRadius: 12, background: '#fff', marginBottom: 8, overflow: 'hidden' }}>
          <button type="button" aria-expanded={!!open[t.id]} onClick={() => setOpen((x) => ({ ...x, [t.id]: !x[t.id] }))} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '11px 14px', border: 0, background: 'none', font: 'inherit', fontSize: 15, fontWeight: 600, color: '#16262e', cursor: 'pointer', textAlign: 'left' }}>
            {t.name}
            {t.tag && <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 8, background: '#eef6f0', color: '#2e7d4f', fontWeight: 400 }}>{t.tag}</span>}
            <span style={{ marginLeft: 'auto', fontSize: 12, color: '#8a979d', fontWeight: 400 }}>{t.agents.length} {t.agents.length === 1 ? 'agent' : 'agents'}</span>
            <span style={{ fontSize: 13, color: '#7a8a92' }}>{open[t.id] ? '▴' : '▾'}</span>
          </button>
          {open[t.id] && (
            <div style={{ borderTop: '1px solid #e6eaed' }}>
              {t.agents.map((a, ai) => (
                <div key={a.id} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12, padding: '12px 14px', borderBottom: '1px solid #eef1f3' }}>
                  <div>
                    <input value={a.name} onChange={(e) => upd(ti, ai, { name: e.target.value })} style={{ ...FIELD, fontSize: 14, fontWeight: 600, marginBottom: 6 }} aria-label="Agent name" />
                    <textarea value={a.desc} onChange={(e) => upd(ti, ai, { desc: e.target.value })} rows={3} style={{ ...FIELD, color: '#5d6f77' }} aria-label="What this agent is responsible for" />
                  </div>
                  <div>
                    <p style={LBL}>CONTROL PROMPT</p>
                    <textarea value={a.prompt} onChange={(e) => upd(ti, ai, { prompt: e.target.value })} rows={5} style={FIELD} aria-label="Control prompt" />
                    {a.maxTries != null && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 12, color: '#5d6f77' }}>Max tries
                        <input type="number" min={1} max={10} value={a.maxTries} onChange={(e) => upd(ti, ai, { maxTries: Number(e.target.value) || 3 })} style={{ ...FIELD, width: 60 }} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {t.id === 't6' && <div style={{ borderTop: '1px solid #eef1f3', padding: '12px 14px' }}><p style={{ margin: '0 0 2px', fontSize: 14, fontWeight: 600 }}>Location Guard distances</p><p style={{ margin: '0 0 8px', fontSize: 12, color: '#8a979d', lineHeight: 1.5 }}>How far a photo may be from the QR location. The frames of the photo folders and the Analysis tab use these same numbers.</p><LocationRules startOpen /></div>}
              {t.id === 't6' && <LabelReaderCard />}
              {t.id === 't7' && <InspectorCard />}
              {t.id === 't5' && <div style={{ borderTop: '1px solid #eef1f3' }}><StepIcons /></div>}
              <div style={{ padding: '8px 14px' }}><button type="button" onClick={() => add(ti)} style={{ border: '1px solid #d5dce0', background: '#fff', borderRadius: 8, padding: '6px 12px', font: 'inherit', fontSize: 13, cursor: 'pointer' }}>Add agent</button></div>
            </div>
          )}
        </div>
      ))}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
        <button type="button" onClick={save} style={{ border: 0, borderRadius: 10, padding: '8px 16px', background: '#0e7c86', color: '#fff', font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>Save agents</button>
        <span style={{ fontSize: 13, color: '#45565e' }}>{msg}</span>
      </div>
      <p style={{ fontSize: 12, color: '#8a979d', marginTop: 8 }}>These prompts are saved for later. Nothing on the site runs these agents yet.</p>
    </div>
  );
}
