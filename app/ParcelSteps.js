'use client';
import { useEffect, useRef, useState } from 'react';
import { ST, Ic } from './OrdersBar';
import { LIB, DEFAULT_RULES, ruleFor } from '../lib/stepicons';

// Under the weather of an action plan: one row per parcel of the element. The steps are the carrier's own scans.
// Steps already passed stay on the left, the step it is at now is highlighted in the middle, what comes next is on the right.
const cache = {};
function getMap(job) {
  const c = cache[job];
  if (c && Date.now() - c.t < 30000) return c.p;
  const p = fetch('/api/orders?chips=1&job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => j.map || {}).catch(() => ({}));
  cache[job] = { t: Date.now(), p };
  return p;
}
let rulesP;
const getRules = () => (rulesP ||= fetch('/api/step-icons', { cache: 'no-store' }).then((r) => r.json()).then((j) => j.rules || DEFAULT_RULES).catch(() => DEFAULT_RULES));
const D = {
  done: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M8 12.5l3 3 5-6',
  truck: ST.transit.ic, box: ST.out.ic, warn: ST.delayed.ic, clock: ST.created.ic,
  site: 'M3 21h18M5 21V9l7-5 7 5v12M10 21v-6h4v6',
  customs: 'M12 3v18M5 8l7-5 7 5M5 13h14',
};
const day = (s) => { if (!s) return ''; const d = new Date(s + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString([], { month: 'short', day: 'numeric' }); };
const hm = (t) => { const m = /T(\d\d):(\d\d)/.exec(t || ''); if (!m) return ''; let h = +m[1]; const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + m[2] + ' ' + ap; };
const etaTxt = (e) => { if (!e) return ''; const d = day(String(e).slice(0, 10)); const m = /T(\d\d)/.exec(e); if (!d) return ''; if (!m) return d; return +m[1] >= 22 ? d + ' by end of day' : d + ', ' + hm(e); };
const hasOff = (t) => /(Z|[+-]\d\d:?\d\d)$/.test(t || '');
const when = (x) => { if (x.ts && hasOff(x.ts)) { const d = new Date(x.ts); if (!isNaN(d)) return { day: d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }), time: d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }; } const d = new Date((x.at || String(x.ts || '').slice(0, 10)) + 'T12:00:00'); return { day: isNaN(d) ? '' : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }), time: hm(x.ts) }; };
const custom = (m) => /custom|clearance|import/i.test(m || '');
function build(o) {
  const st = o.status || 'unknown';
  const raw = Array.isArray(o.steps) ? o.steps : [];
  const past = raw.map((x) => ({ t: x.m, s: [x.p, [day(x.at), hm(x.ts)].filter(Boolean).join(', ')].filter(Boolean).join(' · ') }));
  let cur = null;
  if (past.length) cur = past.pop();
  else if (o.last_scan) cur = { t: ST[st] ? ST[st].l : 'Update', s: o.last_scan };
  else cur = { t: ST[st] ? ST[st].l : 'Not found yet', s: o.eta ? 'Arrives ' + day(String(o.eta).slice(0, 10)) : '' };
  const next = st === 'delivered' ? [] : st === 'out' ? ['Delivered'] : st === 'delayed' ? ['In transit', 'Delivered'] : st === 'transit' ? (custom(cur.t) ? ['Cleared', 'In transit', 'Out for delivery', 'Delivered'] : ['Arrive local facility', 'Out for delivery', 'Delivered']) : st === 'created' ? ['Picked up', 'In transit', 'Out for delivery', 'Delivered'] : [];
  return { past, cur, next, st };
}
function Row({ o, rules, onDrop }) {
  const b = build(o);
  const mark = (t, stroke) => { const r = ruleFor(rules, t); if (r && r.url) return <img src={r.url} alt="" width={24} height={24} style={{ objectFit: 'contain', flex: 'none' }} />; return <Ic d={(LIB[(r && r.icon) || 'dot'] || LIB.dot).d} s={24} c={stroke} />; };
  const ref = useRef(null);
  const [pop, setPop] = useState(false);
  useEffect(() => { const r = ref.current; if (!r) return; const n = r.querySelector('[data-now]'); if (n) r.scrollLeft = n.offsetLeft - (r.clientWidth - n.offsetWidth) / 2; }, [o.id, o.status, (o.steps || []).length]);
  const col = ST[b.st] || ST.unknown;
  const tone = b.st === 'delayed' ? '#d4483b' : custom(b.cur.t) && b.st !== 'delivered' ? '#c98a0b' : b.st === 'delivered' ? '#2e9e5b' : b.st === 'out' ? '#c98a0b' : '#378add';
  const hi = b.st === 'delayed' ? 'rgba(212,72,59,.13)' : tone === '#c98a0b' ? 'rgba(201,138,11,.16)' : b.st === 'delivered' ? 'rgba(46,158,91,.14)' : 'rgba(55,138,221,.13)';
  const step = (key, t, s, kind, stroke) => (
    <div key={key} data-now={kind === 'now' ? '1' : undefined} onClick={kind === 'now' ? () => setPop(true) : undefined} role={kind === 'now' ? 'button' : undefined} style={{ cursor: kind === 'now' ? 'pointer' : undefined, flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 92, maxWidth: 120, textAlign: 'center', fontSize: 11, lineHeight: 1.25, padding: '6px 8px', borderRadius: 12, color: kind === 'now' ? '#3a3a38' : kind === 'done' ? '#8a8576' : '#9a9588', fontWeight: kind === 'now' ? 600 : 400, background: kind === 'now' ? hi : 'transparent' }}>
      {mark(t, stroke)}
      <span style={{ marginTop: 2 }}>{t}</span>
      {s ? <span style={{ fontSize: 10, color: '#8a8576', fontWeight: 400 }}>{s}</span> : null}
    </div>
  );
  const arrow = (k) => <span key={k} style={{ flex: 'none', color: '#b8b4a8', fontSize: 15, padding: '0 2px' }}>{'→'}</span>;
  const items = [];
  b.past.forEach((x, i) => { items.push(step('p' + i, x.t, x.s, 'done', '#2e9e5b')); items.push(arrow('pa' + i)); });
  items.push(step('now', b.cur.t, b.cur.s, 'now', tone));
  b.next.forEach((t, i) => { items.push(arrow('na' + i)); items.push(step('n' + i, t, t === 'Delivered' && o.eta ? 'est. ' + etaTxt(o.eta) : '', 'next', '#9a9588')); });
  return (
    <div style={{ padding: '8px 0', borderTop: '1px solid rgba(20,20,19,.07)' }}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12, color: '#6b6757', marginBottom: 5 }}>
        <b style={{ fontSize: 12.5, color: '#3a3a38', fontWeight: 600 }}>{o.carrier || 'Parcel'}</b>
        <span style={{ fontFamily: 'monospace' }}>{o.tracking}</span><span>{'·'} {o.label || (typeof o.id === 'number' ? 'order #' + o.id : '')}</span>
        {o.eta && b.st !== 'delivered' ? <span>{'·'} arrives {etaTxt(o.eta) || o.eta}</span> : null}
      </div>
      {o.gone ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#a32d2d', margin: '0 0 4px' }}><button type="button" aria-label="Remove this parcel" onClick={() => onDrop && onDrop(o.pid)} style={{ width: 22, height: 22, borderRadius: 11, border: '1px solid #e0b4b0', background: '#fff', color: '#a32d2d', cursor: 'pointer', fontSize: 15, lineHeight: '18px', padding: 0 }}>{'\u2212'}</button><span>The place this number came from was removed or changed. Tap to remove the parcel.</span></div> : null}
      <div ref={ref} style={{ display: 'flex', alignItems: 'center', gap: 2, overflowX: 'auto', scrollbarWidth: 'none', padding: '2px 0' }}>{items}</div>
      {pop ? (
        <div onClick={() => setPop(false)} style={{ position: 'fixed', inset: 0, zIndex: 80, background: 'rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 420, maxHeight: '80vh', overflowY: 'auto', padding: '14px 16px', fontSize: 13, color: '#3a3a38' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}><b style={{ fontSize: 14 }}>All scans {'·'} {o.tracking}</b><button type="button" aria-label="Close" onClick={() => setPop(false)} style={{ border: 0, background: 'none', fontSize: 20, lineHeight: 1, color: '#6b6757', cursor: 'pointer' }}>{'×'}</button></div>
            <div style={{ fontSize: 12, color: '#6b6757', marginBottom: 8 }}>{col.l}{o.eta && b.st !== 'delivered' ? ' · Estimated delivery: ' + (etaTxt(o.eta) || o.eta) : ''}{o.checked_at ? ' · Updated ' + new Date(o.checked_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''}</div>
            <div style={{ borderLeft: '1.5px solid #d6d2c6', marginLeft: 6, paddingLeft: 12 }}>
              {(Array.isArray(o.steps) && o.steps.length ? [...o.steps].reverse() : []).map((x, i, arr) => { const w = when(x); const nd = i === 0 || when(arr[i - 1]).day !== w.day; return (
                <div key={i}>{nd ? <div style={{ fontSize: 11, color: '#8a8576', margin: (i ? '8px' : '0') + ' 0 4px' }}>{w.day}</div> : null}
                  <div style={{ marginBottom: 8 }}><span style={{ fontSize: 12, color: '#6b6757' }}>{w.time}</span><br />{x.m}{x.p ? ' · ' + x.p : ''}</div></div>); })}
              {!(Array.isArray(o.steps) && o.steps.length) ? <div style={{ color: '#8a8576' }}>{b.cur.t}{b.cur.s ? ' · ' + b.cur.s : ''}</div> : null}
            </div>
            <div style={{ fontSize: 11, color: '#8a8576', marginTop: 8, borderTop: '1px solid rgba(20,20,19,.08)', paddingTop: 8 }}>Times in your phone's time zone when the carrier sends one, otherwise the local time at the scan. Scroll for older scans.</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
export default function ParcelSteps({ job, element }) {
  const [l, setL] = useState([]);
  const [rules, setRules] = useState(DEFAULT_RULES);
  useEffect(() => { getRules().then(setRules); }, []);
  useEffect(() => {
    let on = true;
    Promise.all([getMap(job), fetch('/api/numbers?job=' + encodeURIComponent(job) + '&element=' + encodeURIComponent(element), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { parcels: [] })).catch(() => ({ parcels: [] }))]).then(([m, n]) => {
      if (!on) return;
      const orders = (m[String(element)] || []).filter((x) => x.tracking);
      const own = (n.parcels || []).filter((p) => !p.order_id && p.box !== 'dead' && p.box !== 'rejected').map((p) => ({ id: 'p' + p.id, pid: p.id, gone: p.gone_at ? 1 : 0, gnote: p.gone_note, label: p.label || p.pk, tracking: p.tracking, carrier: p.carrier, status: p.status || 'unknown', eta: p.eta, last_scan: p.last_scan, checked_at: p.checked_at, steps: p.steps }));
      setL([...orders, ...own]);
    });
    return () => { on = false; };
  }, [job, element]);
  const drop = async (id) => { const r = await fetch('/api/numbers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }); if (r.ok) setL(l.filter((x) => x.pid !== id)); };
  if (!l.length) return null;
  return (
    <div style={{ margin: '0 0 10px' }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 0.4, color: '#8a8576', textTransform: 'uppercase', marginBottom: 2 }}>Parcels</div>
      {l.map((o) => <Row key={o.id} o={o} rules={rules} onDrop={drop} />)}
    </div>
  );
}
