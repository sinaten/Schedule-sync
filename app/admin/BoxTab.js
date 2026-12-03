'use client';
import { useEffect, useState } from 'react';

// Admin > Box: every parcel the site has found. Dead letter = a number with no project yet.
const BOXES = [['dead', 'Dead letter'], ['transit', 'In transit'], ['delivered', 'Delivered'], ['history', 'History']];
const card = { border: '1px solid #e7e3d8', borderRadius: 12, padding: '12px 14px', background: '#fff', marginBottom: 10 };
const btn = { border: '1px solid #cfd8dc', background: '#fff', borderRadius: 16, padding: '5px 13px', font: 'inherit', fontSize: 14, cursor: 'pointer' };
const dt = (t) => (t ? new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
export default function BoxTab() {
  const [box, setBox] = useState('dead');
  const [d, setD] = useState({ rows: [], jobs: [], orders: [] });
  const [msg, setMsg] = useState('');
  const [pick, setPick] = useState({});
  const [ev, setEv] = useState({});
  const [num, setNum] = useState('');
  const load = (b = box) => fetch('/api/parcels?box=' + b, { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (j.rows) setD(j); }).catch(() => {});
  useEffect(() => { load(box); }, [box]);
  const act = async (o) => {
    setMsg('');
    const r = await fetch('/api/parcels', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) setMsg(j.error || 'Failed'); else load();
  };
  const add = async () => {
    setMsg('');
    const r = await fetch('/api/parcels', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number: num }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(j.error || 'Failed'); return; }
    setNum(''); setMsg(j.created ? 'Added as ' + j.pk : 'Already known: ' + j.pk); load();
  };
  const showEv = async (id) => { if (ev[id]) { setEv({ ...ev, [id]: null }); return; } const j = await fetch('/api/parcels?events=' + id, { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})); setEv({ ...ev, [id]: j.events || [] }); };
  return (
    <div>
      <p className="muted" style={{ margin: '0 0 10px' }}>Every parcel number the site finds (emails, orders) gets its own record and id. Tracking itself runs through AfterShip.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <select value={box} onChange={(e) => setBox(e.target.value)} style={{ padding: '8px 12px', fontSize: 15, borderRadius: 10, border: '1px solid #cfd8dc' }} aria-label="Box">
          {BOXES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <input value={num} onChange={(e) => setNum(e.target.value)} placeholder="Add a number by hand" style={{ padding: '8px 12px', fontSize: 15, borderRadius: 10, border: '1px solid #cfd8dc', minWidth: 210 }} />
        <button type="button" style={btn} onClick={add} disabled={!num.trim()}>Add</button>
        {msg && <span style={{ fontSize: 14, color: '#8a4b0f' }}>{msg}</span>}
      </div>
      {d.rows.length === 0 && <p className="muted">Nothing here.</p>}
      {d.rows.map((p) => (
        <div key={p.id} style={card}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'baseline' }}>
            <b style={{ fontSize: 15 }}>{p.pk}</b>
            <span style={{ fontFamily: 'monospace', fontSize: 14 }}>{p.tracking}</span>
            <span style={{ fontSize: 13, color: '#6b6757' }}>{p.carrier || '?'}{p.status ? ' · ' + p.status : ''}{box === 'history' ? ' · ' + p.box : ''}</span>
          </div>
          <div style={{ fontSize: 13, color: '#6b6757', marginTop: 4 }}>
            {p.job ? 'Project ' + p.job : 'No project yet'}{p.order_id ? ' · order #' + p.order_id : ''}{p.element_id ? ' · card ' + p.element_id : ''} {'·'} found by {p.source || '?'}{p.found_by ? ' (' + p.found_by + ')' : ''} {'·'} {dt(p.created_at)}
          </div>
          {(p.eta || p.last_scan) && <div style={{ fontSize: 13, marginTop: 3 }}>{p.last_scan ? 'Last scan: ' + p.last_scan : ''}{p.eta ? ' · ETA ' + p.eta : ''}</div>}
          {p.delivered_at && <div style={{ fontSize: 13, marginTop: 3 }}>Delivered {dt(p.delivered_at)}</div>}
          {p.box === 'dead' && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              <select value={(pick[p.id] || {}).job || ''} onChange={(e) => setPick({ ...pick, [p.id]: { job: e.target.value } })} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: 14 }}>
                <option value="">Project…</option>{d.jobs.map((j) => <option key={j} value={j}>{j}</option>)}
              </select>
              <select value={(pick[p.id] || {}).order || ''} onChange={(e) => setPick({ ...pick, [p.id]: { ...(pick[p.id] || {}), order: e.target.value } })} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: 14, maxWidth: 220 }}>
                <option value="">No order (just the project)</option>{d.orders.filter((o) => o.job === (pick[p.id] || {}).job).map((o) => <option key={o.id} value={o.id}>#{o.id} {o.title}</option>)}
              </select>
              <button type="button" style={btn} onClick={() => act({ id: p.id, action: 'attach', job: (pick[p.id] || {}).job, order_id: (pick[p.id] || {}).order })}>Attach to order</button>
              <button type="button" style={{ ...btn, color: '#a33' }} onClick={() => act({ id: p.id, action: 'reject' })}>Reject</button>
            </div>
          )}
          {p.box === 'delivered' && (
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <input defaultValue={p.receiver || ''} placeholder="Received by" onBlur={(e) => { if (e.target.value !== (p.receiver || '')) act({ id: p.id, action: 'receiver', receiver: e.target.value }); }} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #cfd8dc', fontSize: 14 }} />
            </div>
          )}
          <button type="button" style={{ ...btn, marginTop: 8, fontSize: 13, padding: '3px 10px' }} onClick={() => showEv(p.id)}>{ev[p.id] ? 'Hide history' : 'Show history'}</button>
          {ev[p.id] && <div style={{ marginTop: 6, fontSize: 13 }}>{ev[p.id].length === 0 ? 'No events.' : ev[p.id].map((e, i) => <div key={i}>{dt(e.at)} {'·'} <b>{e.what}</b> {e.who ? '· ' + e.who : ''} {e.note ? '· ' + e.note : ''}</div>)}</div>}
        </div>
      ))}
    </div>
  );
}
