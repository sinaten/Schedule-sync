'use client';
import { useEffect, useState } from 'react';

// Action plan: one line that shows every number of the card and what it is. Tap to open the list.
export default function CardNumbers({ job, element }) {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { let on = true; fetch('/api/numbers?job=' + encodeURIComponent(job) + '&element=' + encodeURIComponent(element), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (on && j) setD(j); }).catch(() => {}); return () => { on = false; }; }, [job, element]);
  if (!d || !d.issue) return null;
  const row = (k, v, w) => (
    <div style={{ display: 'grid', gridTemplateColumns: '112px minmax(0, 1fr)', gap: 8, padding: '3px 0', fontSize: 12.5 }}>
      <span style={{ color: '#8a8576' }}>{k}</span><span><b style={{ fontFamily: 'monospace', fontWeight: 600, color: '#3a3a38' }}>{v}</b>{w ? <span style={{ color: '#8a8576' }}> {'·'} {w}</span> : null}</span>
    </div>
  );
  return (
    <div style={{ margin: '0 0 10px' }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} style={{ display: 'flex', alignItems: 'center', gap: 6, border: 0, background: 'none', padding: 0, font: 'inherit', fontSize: 12, color: '#6b6757', cursor: 'pointer', maxWidth: '100%' }}>
        <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 0.4, color: '#8a8576', textTransform: 'uppercase' }}>Numbers</span>
        <span style={{ fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.issue} {'→'} {d.plan}{d.parcels.length ? ' → ' + d.parcels.length + (d.parcels.length === 1 ? ' parcel' : ' parcels') : ''}</span>
        <span style={{ fontSize: 11 }}>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div style={{ marginTop: 4, paddingTop: 4, borderTop: '1px solid rgba(20,20,19,.08)' }}>
          {row('Issue card', d.issue, 'the problem')}
          {row('Action plan', d.plan, 'same number as the issue')}
          {row('Element', d.element, 'in the model')}
          {d.jobNo ? row('Job number', d.jobNo, 'typed by you, not linked') : null}
          {d.parcels.map((p, i) => row('Parcel ' + (i + 1), p.label || p.pk, [p.carrier, p.tracking, p.status || p.box].filter(Boolean).join(' ')))}
          {!d.parcels.length ? <div style={{ fontSize: 12.5, color: '#8a8576', padding: '3px 0' }}>No parcels on this card.</div> : null}
        </div>
      )}
    </div>
  );
}
