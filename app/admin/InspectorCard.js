'use client';
import { useEffect, useState } from 'react';

// Admin > AI > Agents > Site Inspector: check now, ask "is there already a setting for this?", ask Claude (only when pressed), and the site map.
// READ ONLY: it reports, it never changes or stops anything.
const B = { border: '1px solid #d5dce0', background: '#fff', borderRadius: 14, padding: '3px 11px', font: 'inherit', fontSize: 12.5, cursor: 'pointer' };
const F = { border: '1px solid #d5dce0', borderRadius: 8, padding: '5px 8px', font: 'inherit', fontSize: 13, background: '#fff', boxSizing: 'border-box', flex: 1, minWidth: 0 };
const box = { border: '1px solid #e6eaed', borderRadius: 8, padding: '5px 8px', fontSize: 12.5, background: '#fff' };
const Arrow = ({ t }) => <div style={{ textAlign: 'center', color: '#8a979d', fontSize: 12, padding: '2px 0' }}>{'↓'} {t || ''}</div>;
export default function InspectorCard() {
  const [d, setD] = useState(null);
  const [q, setQ] = useState('');
  const [m, setM] = useState(null);
  const [cl, setCl] = useState('');
  const [msg, setMsg] = useState('');
  const [map, setMap] = useState(false);
  const load = () => fetch('/api/inspector', { cache: 'no-store' }).then((r) => r.json()).then((j) => (j.error ? setMsg(j.error) : setD(j))).catch(() => setMsg('Could not load'));
  useEffect(() => { load(); }, []);
  async function run() { setMsg('Checking…'); const r = await fetch('/api/inspector', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); const j = await r.json().catch(() => ({})); if (r.ok) { setD({ ...d, ...j }); setMsg(''); } else setMsg(j.error || 'Failed'); }
  async function ask() { if (!q.trim()) return; const r = await fetch('/api/inspector?q=' + encodeURIComponent(q), { cache: 'no-store' }); const j = await r.json().catch(() => ({})); setM(j.matches || []); }
  async function claude() { setCl('Claude is reading…'); const r = await fetch('/api/inspector', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ claude: true }) }); const j = await r.json().catch(() => ({})); setCl(j.claude || j.error || 'Failed'); }
  if (!d) return <p className="muted" style={{ fontSize: 13, padding: '0 14px' }}>{msg || 'Loading…'}</p>;
  const f = d.findings || [];
  return (
    <div style={{ borderTop: '1px solid #eef1f3', padding: '12px 14px' }}>
      <p style={{ margin: '0 0 2px', fontSize: 14, fontWeight: 600 }}>Site Inspector</p>
      <p style={{ margin: '0 0 8px', fontSize: 12, color: '#8a979d', lineHeight: 1.5 }}>Only reports. It never changes, switches off or stops anything. {d.count} settings and rules are in its list. Checked every day, and when you press the button.</p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
        <button type="button" onClick={run} style={{ ...B, background: '#16262e', color: '#fff', border: 0 }}>Check now</button>
        <button type="button" onClick={claude} style={B}>Ask Claude</button>
        <button type="button" onClick={() => setMap(!map)} style={B}>{map ? 'Hide' : 'Show'} site map</button>
        {msg && <b style={{ fontSize: 12, color: '#8a979d' }}>{msg}</b>}
      </div>
      <p style={{ margin: '0 0 4px', fontSize: 12, color: '#8a979d' }}>{d.at ? 'Last check: ' + new Date(d.at).toLocaleString() : 'Not checked yet'} · {f.length ? f.length + ' to look at' : 'nothing found'}</p>
      {f.map((x, i) => <div key={i} style={{ fontSize: 13, color: '#16262e', padding: '5px 0', borderTop: '1px solid #eef1f3' }}>{'⚠'} {x.text}</div>)}
      {cl && <div style={{ fontSize: 13, color: '#16262e', padding: '6px 0', borderTop: '1px solid #eef1f3', whiteSpace: 'pre-wrap' }}><b>Claude:</b> {cl}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} placeholder="Before building: what is it for? (photo frame colour)" style={F} />
        <button type="button" onClick={ask} style={B}>Is there one?</button>
      </div>
      {m && <div style={{ fontSize: 13, marginTop: 6 }}>{m.length ? m.map((e) => <div key={e.key} style={{ padding: '3px 0' }}>{'•'} <b>{e.name}</b> <span style={{ color: '#8a979d' }}>{'—'} {e.where}</span></div>) : <span style={{ color: '#2e7d32' }}>Nothing like it in the list. Safe to build.</span>}</div>}
      {map && (
        <div style={{ marginTop: 12, background: '#f7f8f9', borderRadius: 10, padding: 10 }}>
          <div style={{ fontSize: 12, color: '#8a979d', marginBottom: 4 }}>Where numbers come from</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
            <div style={box}>Photos</div><div style={box}>Cards, chat, follow-up</div><div style={box}>Email</div><div style={box}>Typed by hand</div>
          </div>
          <Arrow />
          <div style={{ ...box, textAlign: 'center', background: '#e8f1fb', color: '#0c447c', borderColor: '#b5d4f4' }}>Eyes of Sina (Label Reader) and Postman: find the number, check the digit</div>
          <Arrow />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, fontSize: 12 }}>
            <div style={{ ...box, textAlign: 'center', color: '#a32d2d' }}>Dead letter</div><div style={{ ...box, textAlign: 'center', color: '#185fa5' }}>In transit</div><div style={{ ...box, textAlign: 'center', color: '#3b6d11' }}>Delivered</div>
          </div>
          <Arrow t="Sorter asks AfterShip, next check from the carrier's report" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
            <div style={box}>Action plan card: parcel steps</div><div style={box}>Bell: Troubleshooter, Inspector</div>
          </div>
          <div style={{ fontSize: 12, color: '#8a979d', margin: '10px 0 4px' }}>Where each setting lives</div>
          <div style={{ fontSize: 12.5, lineHeight: 1.7, color: '#16262e' }}>Photo distance: Eyes of Sina {'·'} Label limits: Eyes of Sina {'·'} Step icons: Postman {'·'} ID formats: Data mapping {'·'} Media limits, QR, Fade, History, Access: Settings</div>
          <div style={{ fontSize: 11.5, color: '#8a979d', marginTop: 6 }}>The map is kept in the code next to the list, so it is updated when a feature is built.</div>
        </div>
      )}
    </div>
  );
}
