'use client';
import { useEffect, useState } from 'react';

// Admin > AI > Agents > Eyes of Sina > Label Reader: on / off, old-photo scan, daily cap, today's numbers, and a button to read some photos now.
const F = { border: '1px solid #d5dce0', borderRadius: 8, padding: '5px 8px', font: 'inherit', fontSize: 13, background: '#fff', boxSizing: 'border-box', width: 64, textAlign: 'center' };
const B = { border: '1px solid #d5dce0', background: '#fff', borderRadius: 14, padding: '3px 11px', font: 'inherit', fontSize: 12.5, cursor: 'pointer' };
export default function LabelReaderCard() {
  const [d, setD] = useState(null);
  const [cfg, setCfg] = useState(null);
  const [msg, setMsg] = useState('');
  const load = () => fetch('/api/label-reader', { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (j.cfg) { setD(j); setCfg(j.cfg); } else setMsg(j.error || 'Failed'); }).catch(() => setMsg('Could not load'));
  useEffect(() => { load(); }, []);
  async function save() {
    setMsg('Saving…');
    const r = await fetch('/api/label-reader', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cfg) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setCfg(j.cfg); setMsg('Saved'); setTimeout(() => setMsg(''), 1500); } else setMsg(j.error || 'Failed');
  }
  async function now() {
    setMsg('Reading photos…');
    const r = await fetch('/api/label-reader', { method: 'POST' });
    const j = await r.json().catch(() => ({}));
    setMsg(!r.ok ? j.error || 'Failed' : j.off ? 'Label Reader is off' : j.capped ? 'Daily limit reached' : j.stopped ? 'Stopped: ' + (j.stopped === 'nokey' ? 'no ANTHROPIC_API_KEY in Vercel' : j.stopped === 'limit' ? 'Claude limit or credit' : j.stopped) : 'Read ' + (j.read || 0) + ' photo(s): ' + (j.found || 0) + ' number(s) found, ' + (j.bad || 0) + ' to check, ' + (j.none || 0) + ' without label');
    load();
  }
  if (!cfg) return <p className="muted" style={{ fontSize: 13, padding: '0 14px' }}>{msg || 'Loading…'}</p>;
  const row = { display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', fontSize: 13, color: '#16262e' };
  return (
    <div style={{ borderTop: '1px solid #eef1f3', padding: '12px 14px' }}>
      <p style={{ margin: '0 0 2px', fontSize: 14, fontWeight: 600 }}>Label Reader settings</p>
      <p style={{ margin: '0 0 8px', fontSize: 12, color: '#8a979d', lineHeight: 1.5 }}>Reads each photo once, every 10 minutes. A photo with a parcel label sends its number to the Box (a wrong check digit goes to Dead letter). Photos with no label are skipped.</p>
      <label style={row}><input type="checkbox" checked={cfg.on} onChange={(e) => setCfg({ ...cfg, on: e.target.checked })} /> On</label>
      <label style={row}><input type="checkbox" checked={cfg.old} onChange={(e) => setCfg({ ...cfg, old: e.target.checked })} /> Also read older photos once, going back <input type="number" min={1} max={90} value={cfg.days} onChange={(e) => setCfg({ ...cfg, days: e.target.value })} style={F} /> days</label>
      <label style={row}>Photos read per day, at most <input type="number" min={1} max={500} value={cfg.cap} onChange={(e) => setCfg({ ...cfg, cap: e.target.value })} style={F} /></label>
      <p style={{ margin: '6px 0', fontSize: 12, color: '#8a979d' }}>Today: {d.stats.read} read · {d.stats.none} without label · {d.stats.labels} labels found in total{d.key ? '' : ' · ANTHROPIC_API_KEY is missing in Vercel'}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" onClick={save} style={{ ...B, background: '#16262e', color: '#fff', border: 0 }}>Save</button>
        <button type="button" onClick={now} style={B}>Read photos now</button>
        {msg && <b style={{ fontSize: 12, color: /^(Saved|Read)/.test(msg) ? '#2e7d32' : '#8a979d' }}>{msg}</b>}
      </div>
    </div>
  );
}
