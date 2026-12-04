'use client';
import { useEffect, useState } from 'react';
import { Ic } from './OrdersBar';

// A small bell on the card: lights up when something changed (a parcel changed status, arrived, or the place its number came from was removed). Opening it marks the news as seen.
export default function CardBell({ job, element }) {
  const [d, setD] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const load = () => fetch('/api/card-alerts?job=' + encodeURIComponent(job) + '&element=' + encodeURIComponent(element), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { items: [], unread: 0 })).then(setD).catch(() => {});
  useEffect(() => { load(); }, [job, element]);
  if (!d.items.length) return null;
  const toggle = async () => {
    const o = !open; setOpen(o);
    if (o && d.unread) { await fetch('/api/card-alerts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element }) }).catch(() => {}); setD({ ...d, unread: 0, items: d.items.map((x) => ({ ...x, fresh: false })) }); }
  };
  return (
    <div style={{ margin: '0 0 8px' }}>
      <button type="button" onClick={toggle} aria-label="News on this card" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', fontSize: 12, color: '#6b6757' }}>
        <span style={{ position: 'relative', display: 'inline-flex' }}><Ic d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6 M10 19a2 2 0 0 0 4 0" s={18} c={d.unread ? '#e24b4a' : '#9a9588'} />{d.unread > 0 && <span style={{ position: 'absolute', top: -4, right: -6, minWidth: 14, height: 14, borderRadius: 7, background: '#e24b4a', color: '#fff', fontSize: 10, lineHeight: '14px', textAlign: 'center', padding: '0 3px' }}>{d.unread}</span>}</span>
        {d.unread ? d.unread + ' new on this card' : 'News on this card'} <span style={{ color: '#9a9686' }}>{open ? '\u25B4' : '\u25BE'}</span>
      </button>
      {open && <div style={{ marginTop: 4 }}>{d.items.map((x) => <div key={x.id} style={{ fontSize: 12.5, color: x.fresh ? '#141413' : '#6b6757', padding: '3px 0', borderTop: '1px solid rgba(20,20,19,.07)' }}>{x.text} <span style={{ color: '#9a9686' }}>{'\u00b7'} {new Date(x.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></div>)}</div>}
    </div>
  );
}
