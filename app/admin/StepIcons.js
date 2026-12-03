'use client';
import { useEffect, useState } from 'react';
import { LIB, DEFAULT_RULES } from '../../lib/stepicons';
import { Ic } from '../OrdersBar';

// Admin > AI > Agents > Postman: which icon each parcel step gets. The first rule whose words are in the carrier's text wins.
const F = { border: '1px solid #d5dce0', borderRadius: 8, padding: '5px 8px', font: 'inherit', fontSize: 13, background: '#fff', boxSizing: 'border-box', width: '100%', height: 32 };
const B = { border: '1px solid #d5dce0', background: '#fff', borderRadius: 14, padding: '3px 11px', font: 'inherit', fontSize: 12.5, cursor: 'pointer' };
const Icon = ({ r }) => (r.url ? <img src={r.url} alt="" width={22} height={22} style={{ objectFit: 'contain' }} /> : <Ic d={(LIB[r.icon] || LIB.dot).d} s={22} c="#444441" />);
export default function StepIcons() {
  const [rules, setRules] = useState(null);
  const [missing, setMissing] = useState([]);
  const [edit, setEdit] = useState(null);
  const [nw, setNw] = useState({ name: '', icon: 'truck', url: '' });
  const [msg, setMsg] = useState('');
  const load = () => fetch('/api/step-icons', { cache: 'no-store' }).then((r) => r.json()).then((j) => { setRules(j.rules || []); setMissing(j.missing || []); }).catch(() => setMsg('Could not load'));
  useEffect(() => { load(); }, []);
  const save = async (list) => {
    setMsg('');
    const r = await fetch('/api/step-icons', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rules: list }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(j.error || 'Failed'); return; }
    setMsg('Saved'); setEdit(null); load();
  };
  if (!rules) return <p className="muted" style={{ fontSize: 13 }}>{msg || 'Loading…'}</p>;
  const upd = (i, p) => setRules(rules.map((r, k) => (k === i ? { ...r, ...p } : r)));
  const picker = (r, set) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.4fr)', gap: 8 }}>
      <select value={r.url ? 'url' : r.icon} onChange={(e) => (e.target.value === 'url' ? set({ url: r.url || 'https://' }) : set({ icon: e.target.value, url: '' }))} style={F}>
        {Object.entries(LIB).map(([k, v]) => <option key={k} value={k}>{v.l}</option>)}<option value="url">Image from a web address…</option>
      </select>
      {r.url !== undefined && r.url !== '' ? <input value={r.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://… .svg or .png" style={F} /> : <span />}
    </div>
  );
  return (
    <div style={{ padding: '12px 14px' }}>
      <p style={{ margin: '0 0 2px', fontSize: 14, fontWeight: 600 }}>Step icons</p>
      <p style={{ margin: '0 0 8px', fontSize: 12, color: '#8a979d', lineHeight: 1.5 }}>Each step of a parcel gets its icon from the words in the carrier's text. The first row that matches wins.</p>
      {rules.map((r, i) => (
        <div key={r.id} style={{ borderTop: '1px solid #eef1f3', padding: '8px 0' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '34px minmax(0, 1.2fr) minmax(0, 1.8fr) auto', gap: 10, alignItems: 'center', fontSize: 13 }}>
            <span style={{ width: 34, height: 34, borderRadius: 9, border: '1px solid #e6eaed', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}><Icon r={r} /></span>
            <b style={{ fontWeight: 600 }}>{r.name}</b>
            <span style={{ color: '#6b7a82', fontSize: 12, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.words}</span>
            <span style={{ display: 'flex', gap: 6 }}>
              <button type="button" style={B} onClick={() => setEdit(edit === i ? null : i)}>{edit === i ? 'Close' : 'Change'}</button>
              <button type="button" style={{ ...B, color: '#a33' }} onClick={() => save(rules.filter((_, k) => k !== i))}>Remove</button>
            </span>
          </div>
          {edit === i && (
            <div style={{ display: 'grid', gap: 8, marginTop: 8, padding: '8px 0 2px 44px' }}>
              <input value={r.name} onChange={(e) => upd(i, { name: e.target.value })} style={F} aria-label="Step name" />
              <input value={r.words} onChange={(e) => upd(i, { words: e.target.value })} placeholder="Words, separated by commas" style={F} aria-label="Words" />
              {picker(r, (p) => upd(i, p))}
              <div><button type="button" style={{ ...B, background: '#0e7c86', color: '#fff', border: 0 }} onClick={() => save(rules)}>Save this change</button></div>
            </div>
          )}
        </div>
      ))}
      {missing.length > 0 && (
        <div style={{ marginTop: 8, fontSize: 12, color: '#8a4b0f', background: '#fdf1dc', borderRadius: 8, padding: '7px 10px', lineHeight: 1.6 }}>
          These steps have no icon yet (they show a plain dot): {missing.map((m) => <button key={m} type="button" onClick={() => setNw({ ...nw, name: m })} style={{ ...B, margin: '2px 4px 2px 0', fontSize: 12 }}>{m}</button>)}
        </div>
      )}
      <div style={{ borderTop: '1px solid #eef1f3', marginTop: 10, paddingTop: 10, display: 'grid', gap: 8 }}>
        <input value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} placeholder="Step name or words, e.g. Held for pickup" style={F} aria-label="New step" />
        {picker(nw, (p) => setNw({ ...nw, ...p }))}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" style={B} disabled={!nw.name.trim()} onClick={() => { const nm = nw.name.trim(); save([{ id: 'r' + Date.now().toString(36), name: nm.slice(0, 60), words: nm.toLowerCase(), icon: nw.icon, url: nw.url }, ...rules]); setNw({ name: '', icon: 'truck', url: '' }); }}>Add</button>
          <button type="button" style={B} onClick={() => save(DEFAULT_RULES)}>Reset all</button>
          <span style={{ fontSize: 13, color: '#45565e' }}>{msg}</span>
        </div>
        <p style={{ margin: 0, fontSize: 11.5, color: '#8a979d' }}>An image from a web address is loaded from that site. Use only addresses you trust (https only).</p>
      </div>
    </div>
  );
}
