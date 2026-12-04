'use client';
import { useEffect, useRef, useState } from 'react';
import { ST, Ic } from '../OrdersBar';

// Admin > Box: four independent sections. Each has its own filters (run on the server) and its own list.
const IC_BOX = 'M3 8l9-5 9 5v9l-9 5-9-5z M3 8l9 5 9-5 M12 13v9';
const IC_TRUCK = 'M3 7h11v9H3z M14 10h4l3 3v3h-7z';
const IC_OK = 'M5 12l5 5L20 7';
const IC_HIST = 'M3 12a9 9 0 1 0 3-6.7 M3 4v5h5 M12 8v4l3 2';
const IC_LOST = 'M4 6h16v12H4z M4 7l8 6 8-6 M17 3l4 4 M21 3l-4 4';
const IC_MAIL = 'M4 6h16v12H4z M4 7l8 6 8-6';
const SECS = [
  { k: 'dead', l: 'Dead letter', ic: IC_LOST, bg: '#fdecea', c: '#791f1f', f: ['q', 'from', 'to', 'by', 'carrier'] },
  { k: 'transit', l: 'In transit', ic: IC_TRUCK, bg: '#e1effb', c: '#0c447c', f: ['q', 'from', 'to', 'by', 'carrier', 'job', 'status'] },
  { k: 'delivered', l: 'Delivered', ic: IC_OK, bg: '#e4f5ea', c: '#27500a', f: ['q', 'from', 'to', 'receiver', 'by', 'job'] },
  { k: 'history', l: 'History', ic: IC_HIST, bg: '#efeafb', c: '#3c3489', f: ['q', 'from', 'to', 'hbox', 'by', 'receiver'] },
];
const LAB = { q: 'Search', from: 'From', to: 'To', by: 'Created by', carrier: 'Carrier', job: 'Project', status: 'Status', receiver: 'Received by', hbox: 'Box' };
const dt = (t) => (t ? new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');
const inp = { width: '100%', boxSizing: 'border-box', border: '1px solid #cfd8dc', borderRadius: 8, padding: '5px 8px', font: 'inherit', fontSize: 13, height: 32, background: '#fff' };
const btn = { border: '1px solid #cfd8dc', background: '#fff', borderRadius: 14, padding: '3px 11px', font: 'inherit', fontSize: 13, cursor: 'pointer', height: 30 };
const SRC = { 'email received': 'email received', 'email sent': 'email sent', email: 'email', 'email subject': 'email', 'by hand': 'by hand', order: 'order', photo: 'Eyes of Sina, photo', 'photo (check digit failed, please look)': 'Eyes of Sina, photo, check digit failed' };

function Badge({ st }) {
  const s = ST[st];
  if (!s) return st ? <span style={{ fontSize: 12 }}>{st}</span> : null;
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: s.bg, color: s.c, borderRadius: 9, padding: '2px 8px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}><Ic d={s.ic} s={13} c={s.c} />{s.l}</span>;
}
function Section({ sec, wide, d, f, setF, open, setOpen, act, pick, setPick, ev, showEv }) {
  const o = d.options || {};
  const sel = (k, list) => (
    <select value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} style={inp}>
      <option value="">All</option>{list.map((x) => <option key={x} value={x}>{x}</option>)}
    </select>
  );
  const field = (k) => {
    if (k === 'q') return <input value={f.q || ''} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Number, PK id, project, order" style={inp} />;
    if (k === 'from' || k === 'to') return <input type="date" value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} style={inp} />;
    if (k === 'hbox') return <select value={f.hbox || ''} onChange={(e) => setF({ ...f, hbox: e.target.value })} style={inp}><option value="">All</option><option value="dead">Dead letter</option><option value="transit">In transit</option><option value="delivered">Delivered</option><option value="rejected">Rejected</option></select>;
    return sel(k, o[k] || []);
  };
  const lab = (k) => (k === 'from' || k === 'to') ? (sec.k === 'delivered' ? 'Delivered ' : 'Created ') + LAB[k].toLowerCase() : LAB[k];
  const any = Object.values(f).some(Boolean);
  const dead = sec.k === 'dead';
  return (
    <div style={{ display: open ? 'block' : 'none', background: 'transparent', border: '1px solid rgba(20,20,19,.12)', borderRadius: 12, overflow: 'hidden', marginBottom: 12 }}>
      <div style={{ padding: '10px 14px', fontWeight: 600, fontSize: 15, borderBottom: '1px solid rgba(20,20,19,.1)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 28, height: 28, borderRadius: 8, background: sec.bg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Ic d={sec.ic} s={17} c={sec.c} /></span>{sec.l}<span style={{ fontWeight: 400, fontSize: 13, color: '#6b6757' }}>{d.rows.length} shown</span>
        <button type="button" style={{ ...btn, marginLeft: 'auto' }} onClick={() => setOpen(false)}>Close</button>
      </div>
      <div style={{ padding: '8px 14px', background: 'transparent', borderBottom: '1px solid rgba(20,20,19,.1)', display: 'grid', gridTemplateColumns: wide ? sec.f.map((k) => (k === 'q' ? '1.7fr' : '1fr')).join(' ') + ' auto' : 'repeat(2, minmax(0, 1fr))', gap: 8, alignItems: 'end' }}>
        {sec.f.map((k) => <div key={k} style={{ minWidth: 0, gridColumn: !wide && k === 'q' ? '1 / -1' : undefined }}><label style={{ fontSize: 11, color: '#8a8576', display: 'block', marginBottom: 2 }}>{lab(k)}</label>{field(k)}</div>)}
        <button type="button" style={btn} onClick={() => setF({})} disabled={!any}>Clear</button>
      </div>
      {d.rows.length === 0 && <div style={{ padding: '16px 14px', fontSize: 14, color: '#6b6757' }}>{any ? 'Nothing matches these filters.' : 'Nothing here.'}</div>}
      {d.rows.map((p) => {
        const pk = pick[p.id] || {};
        const isOpen = !!ev[p.id];
        const mini = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 };
        return (
          <div key={p.id} style={{ borderBottom: '1px solid rgba(20,20,19,.08)' }}>
            <div onClick={() => showEv(p.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') showEv(p.id); }} style={{ display: 'grid', gridTemplateColumns: wide ? '22px 84px minmax(0, 1.5fr) 52px minmax(0, 1.1fr) minmax(0, .9fr) minmax(0, .9fr) 110px' : '22px 78px minmax(0, 1fr) auto', gap: 10, alignItems: 'center', padding: '8px 14px', cursor: 'pointer', fontSize: 13 }}>
              <Ic d={p.box === 'delivered' ? IC_OK : p.box === 'dead' ? IC_MAIL : IC_BOX} s={17} c="#6b6757" />
              <b style={{ fontFamily: 'monospace', fontSize: 12.5, ...mini }} title={p.label ? p.pk : undefined}>{p.label || p.pk}</b>
              <span style={{ fontFamily: 'monospace', ...mini }}>{p.tracking}</span>
              {wide && <span style={{ color: '#6b6757', ...mini }}>{p.carrier || '?'}</span>}
              {wide ? <span style={mini}>{p.status ? <Badge st={p.status} /> : <span style={{ color: '#8a8576' }}>{p.box === 'dead' ? 'No project' : ''}</span>}</span> : <span>{p.status ? <Badge st={p.status} /> : null}</span>}
              {wide && <span style={{ color: '#6b6757', ...mini }}>{p.job ? p.job + (p.order_id ? ' · #' + p.order_id : '') : '—'}</span>}
              {wide && <span style={{ color: '#6b6757', ...mini }}>{p.box === 'delivered' ? (p.receiver || '—') : (p.found_by || '—')}</span>}
              {wide && <span style={{ color: '#8a8576', textAlign: 'right', ...mini }}>{dt(p.box === 'delivered' && p.delivered_at ? p.delivered_at : p.created_at)}</span>}
            </div>
            {isOpen && (
              <div style={{ padding: '2px 14px 10px 46px', fontSize: 12.5, color: '#6b6757', lineHeight: 1.6 }}>
                <div>{p.pk}{p.label ? ' (' + p.label + ')' : ''} {'·'} {p.carrier || '?'} {'·'} {p.job ? 'project ' + p.job : 'no project yet'}{p.order_id ? ' · order #' + p.order_id : ''}{p.ref ? ' · found in ' + p.ref : p.element_id ? ' · card ' + p.element_id : ''} {'·'} created by {p.found_by || '?'} ({SRC[p.source] || p.source || '?'}) {'·'} {dt(p.created_at)}{p.last_scan ? ' · ' + p.last_scan : ''}{p.eta ? ' · ETA ' + p.eta : ''}{p.delivered_at ? ' · delivered ' + dt(p.delivered_at) : ''}{p.receiver ? ' · received by ' + p.receiver : ''}</div>
                <div style={{ margin: '4px 0', padding: '6px 0', borderTop: '1px solid #ebe6d8' }}>
                  {p.gone_at && <div style={{ color: '#a32d2d' }}><b>Source removed</b> {'\u00b7'} {p.gone_note} ({dt(p.gone_at)}). Nothing was deleted: remove it from the action plan card with the minus button.</div>}
                  <div><b>Report</b> {'·'} {(ST[p.status] && ST[p.status].l) || p.status || 'not asked yet'}{p.eta ? ' · ETA ' + p.eta : ''}{p.last_scan ? ' · last scan: ' + p.last_scan : ''}</div>
                  {Array.isArray(p.steps) && p.steps.length > 0 && <div>{p.steps.slice(-6).map((s, k) => (<div key={k}>{'\u203a'} {s.m}{s.p ? ' · ' + s.p : ''}{s.at ? ' · ' + dt(s.at) : ''}</div>))}</div>}
                  <div>{p.checked_at ? 'Asked the carrier: ' + dt(p.checked_at) : 'Not asked yet'}{p.next_check ? ' · next check: ' + dt(p.next_check) + (p.next_note ? ' (' + p.next_note + ')' : '') : p.next_note ? ' · ' + p.next_note : ''}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '6px 0', alignItems: 'center' }}>
                  {p.box === 'dead' && (
                    <>
                      <select value={pk.job || ''} onChange={(e) => setPick({ ...pick, [p.id]: { job: e.target.value } })} style={{ ...inp, width: 150, height: 30 }}><option value="">Project…</option>{d.jobs.map((j) => <option key={j} value={j}>{j}</option>)}</select>
                      <select value={pk.order || ''} onChange={(e) => setPick({ ...pick, [p.id]: { ...pk, order: e.target.value } })} style={{ ...inp, width: 190, height: 30 }}><option value="">No order (project only)</option>{d.orders.filter((x) => x.job === pk.job).map((x) => <option key={x.id} value={x.id}>#{x.id} {x.title}</option>)}</select>
                      <button type="button" style={btn} onClick={() => act({ id: p.id, action: 'attach', job: pk.job, order_id: pk.order })}>Attach to order</button>
                      <button type="button" style={{ ...btn, color: '#a33' }} onClick={() => act({ id: p.id, action: 'reject' })}>Reject</button>
                    </>
                  )}
                  {p.box === 'delivered' && <input defaultValue={p.receiver || ''} placeholder="Received by" onBlur={(e) => { if (e.target.value !== (p.receiver || '')) act({ id: p.id, action: 'receiver', receiver: e.target.value }); }} style={{ ...inp, width: 170, height: 30 }} />}
                </div>
                {ev[p.id].length === 0 ? <div>No events.</div> : ev[p.id].map((e, i) => <div key={i}>{dt(e.at)} {'·'} <b>{e.what}</b>{e.who ? ' · ' + e.who : ''}{e.note ? ' · ' + e.note : ''}</div>)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
export default function BoxTab() {
  const [wide, setWide] = useState(true);
  const [open, setOpen] = useState({ dead: true });
  const [fs, setFs] = useState({});
  const [data, setData] = useState({});
  const [msg, setMsg] = useState('');
  const [pick, setPick] = useState({});
  const [ev, setEv] = useState({});
  const [num, setNum] = useState('');
  const [last, setLast] = useState(undefined);
  useEffect(() => { const f = () => fetch('/api/parcels?last=1', { cache: 'no-store' }).then((r) => r.json()).then((j) => setLast(j)).catch(() => {}); f(); const t = setInterval(f, 60000); return () => clearInterval(t); }, []);
  const tm = useRef({});
  useEffect(() => { const r = () => setWide(window.innerWidth >= 820); r(); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, []);
  const load = (k, f = fs[k] || {}) => {
    const qs = new URLSearchParams({ box: k }); Object.entries(f).forEach(([a, b]) => { if (b) qs.set(a, b); });
    return fetch('/api/parcels?' + qs, { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (j.rows) setData((x) => ({ ...x, [k]: j })); }).catch(() => {});
  };
  const loadAll = () => SECS.forEach((s) => load(s.k));
  useEffect(() => { loadAll(); }, []);
  const setF = (k, f) => { setFs((x) => ({ ...x, [k]: f })); clearTimeout(tm.current[k]); tm.current[k] = setTimeout(() => load(k, f), 300); };
  const act = async (o) => {
    setMsg('');
    const r = await fetch('/api/parcels', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) setMsg(j.error || 'Failed'); else loadAll();
  };
  const add = async () => {
    setMsg('');
    const r = await fetch('/api/parcels', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ number: num }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(j.error || 'Failed'); return; }
    setNum(''); setMsg(j.created ? 'Added as ' + j.pk : 'Already known: ' + j.pk); loadAll();
  };
  const showEv = async (id) => { if (ev[id]) { setEv({ ...ev, [id]: null }); return; } const j = await fetch('/api/parcels?events=' + id, { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})); setEv({ ...ev, [id]: j.events || [] }); };
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <input value={num} onChange={(e) => setNum(e.target.value)} placeholder="Add a number by hand" style={{ ...inp, width: 240 }} />
        <button type="button" style={btn} onClick={add} disabled={!num.trim()}>Add</button>
        <button type="button" style={btn} onClick={async () => { setMsg('Scanning…'); const r = await fetch('/api/parcels/scan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ days: 30 }) }); const j = await r.json().catch(() => ({})); setMsg(r.ok ? 'Scanned ' + j.texts + ' texts: ' + j.numbers + ' numbers, ' + j.added + ' new, ' + j.moved + ' placed' : (j.error || 'Failed')); loadAll(); }}>Scan now</button>
        {msg && <span style={{ fontSize: 14, color: '#8a4b0f' }}>{msg}</span>}
        <span style={{ fontSize: 13, color: '#6b6757', marginLeft: 'auto' }}>Every number the site finds gets its own id. Tracking runs through AfterShip.</span>
      </div>
      {last !== undefined && <p style={{ margin: '0 0 8px', fontSize: 12.5, color: last && last.last && Date.now() - new Date(last.last.at).getTime() < 25 * 60000 ? '#2e7d32' : '#b00020' }}>{last && last.last ? 'Last scan: ' + dt(last.last.at) + ' (' + (last.last.by === 'cron' ? 'automatic' : last.last.by === 'visit' ? 'automatic, while the site is open' : 'button') + ')' + (last.last.looked != null ? ' · asked the carrier for ' + last.last.looked + ' parcel(s)' : '') + (last.last.mails != null ? ' · emails read ' + last.last.mails : '') + (last.last.errors && last.last.errors.length ? ' · PROBLEM: ' + last.last.errors.join(' | ') : '') : 'No scan has run yet'}{last && !last.key ? ' · AFTERSHIP_API_KEY is missing in Vercel' : ''}{last && last.last && Date.now() - new Date(last.last.at).getTime() >= 25 * 60000 ? ' · older than 25 minutes: the automatic scan is not running' : ''}</p>}
      <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#6b6757', lineHeight: 1.6 }}>Numbers: <b style={{ fontFamily: 'monospace', fontWeight: 600 }}>MR-ISS-0018</b> issue card {'\u2192'} <b style={{ fontFamily: 'monospace', fontWeight: 600 }}>MR-AP-0018</b> its action plan (same number) {'\u2192'} <b style={{ fontFamily: 'monospace', fontWeight: 600 }}>MR-AP-0018-P1</b> its parcels. <b style={{ fontFamily: 'monospace', fontWeight: 600 }}>PK-000123</b> is the parcel's own id (for QR). A parcel with no card has only its PK id.</p>
      <div style={{ display: 'grid', gridTemplateColumns: wide ? 'repeat(4, minmax(0, 1fr))' : 'repeat(2, minmax(0, 1fr))', gap: 10, marginBottom: 12 }}>
        {SECS.map((s) => {
          const n = data[s.k] ? data[s.k].rows.length : 0;
          return (
            <button key={s.k} type="button" onClick={() => setOpen({ ...open, [s.k]: !open[s.k] })} aria-expanded={!!open[s.k]} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', background: 'transparent', border: open[s.k] ? '1.5px solid #378add' : '1px solid rgba(20,20,19,.14)', borderRadius: 12, font: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}>
              <span style={{ width: 30, height: 30, borderRadius: 8, background: s.bg, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Ic d={s.ic} s={18} c={s.c} /></span>
              {s.l}
              <span style={{ marginLeft: 'auto', background: s.bg, color: s.c, borderRadius: 10, fontSize: 12, padding: '1px 9px' }}>{n}</span>
            </button>
          );
        })}
      </div>
      {SECS.map((s) => data[s.k] ? <Section key={s.k} sec={s} wide={wide} d={data[s.k]} f={fs[s.k] || {}} setF={(f) => setF(s.k, f)} open={!!open[s.k]} setOpen={(v) => setOpen({ ...open, [s.k]: v })} act={act} pick={pick} setPick={setPick} ev={ev} showEv={showEv} /> : null)}
    </div>
  );
}
