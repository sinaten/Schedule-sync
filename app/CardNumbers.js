'use client';
import { useEffect, useState } from 'react';
import { ST, Ic } from './OrdersBar';
const ICO = {
  issue: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 8v5 M12 16.5v.01',
  plan: 'M9 4h6v3H9z M7 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-1 M9 12h6 M9 16h4',
  element: 'M4 4h16v16H4z M4 12h16 M12 4v16',
  job: 'M5 9h14 M5 15h14 M10 4L8 20 M16 4l-2 16',
  parcel: 'M3 8l9-5 9 5v9l-9 5-9-5z M3 8l9 5 9-5 M12 13v9',
};

// Action plan: one line that shows every number of the card and what it is. Tap to open the list.
export default function CardNumbers({ job, element }) {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { let on = true; fetch('/api/numbers?job=' + encodeURIComponent(job) + '&element=' + encodeURIComponent(element), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (on && j) setD(j); }).catch(() => {}); return () => { on = false; }; }, [job, element]);
  if (!d || !d.issue) return null;
  const row = (k, v, w, ic, col) => (
    <div style={{ display: 'grid', gridTemplateColumns: '20px 92px minmax(0, 1fr)', gap: 8, padding: '4px 0', fontSize: 12.5, alignItems: 'start' }}>
      <Ic d={ic || ICO.parcel} s={17} c={col || '#6b6757'} />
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
          {row('Issue card', d.issue, 'the problem', ICO.issue, '#d4483b')}
          {row('Action plan', d.plan, 'same number as the issue', ICO.plan, '#2c7a47')}
          {row('Element', d.element, 'in the model', ICO.element, '#378add')}
          {d.jobNo ? row('Job number', d.jobNo, 'typed by you, not linked', ICO.job, '#9a9588') : null}
          {d.parcels.map((p, i) => { const s = ST[p.status || (p.box === 'delivered' ? 'delivered' : 'unknown')] || ST.unknown; const tone = { transit: '#378add', out: '#c98a0b', delivered: '#2e9e5b', delayed: '#d4483b' }[p.status] || '#6b6757'; return row('Parcel ' + (i + 1), p.label || p.pk, [p.label ? p.pk : '', p.carrier, p.tracking, s.l].filter(Boolean).join(' \u00b7 '), s.ic, tone); })}
          {!d.parcels.length ? <div style={{ fontSize: 12.5, color: '#8a8576', padding: '3px 0' }}>No parcels on this card.</div> : null}
        </div>
      )}
    </div>
  );
}
