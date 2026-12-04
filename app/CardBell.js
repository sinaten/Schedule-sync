'use client';
import { useEffect, useState } from 'react';

// The bell in the header of every issue card, to the left of the mail button. It lights up (red number) when something changed on the card:
// a parcel changed status or arrived, or the place a tracking number came from was removed. Opening it marks the news as seen.
const ev = (job, el) => 'cardbell:' + job + ':' + el;
function useAlerts(job, element) {
  const [d, setD] = useState({ items: [], unread: 0 });
  const load = () => fetch('/api/card-alerts?job=' + encodeURIComponent(job) + '&element=' + encodeURIComponent(element), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { items: [], unread: 0 })).then(setD).catch(() => {});
  useEffect(() => { load(); const h = () => load(); window.addEventListener(ev(job, element), h); return () => window.removeEventListener(ev(job, element), h); }, [job, element]);
  return d;
}
export function BellButton({ job, element, on, onClick }) {
  const d = useAlerts(job, element);
  return (
    <button type="button" aria-label="News on this card" title="News on this card" onClick={onClick} style={{ position: 'relative', border: '1px solid ' + (on ? '#3b82f6' : '#d9d5c8'), background: on ? '#eaf2ff' : '#fff', borderRadius: 12, width: 30, height: 26, padding: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={d.unread ? '#e24b4a' : '#3b4a52'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
      {d.unread > 0 && <span style={{ position: 'absolute', top: -6, right: -6, minWidth: 15, height: 15, borderRadius: 8, background: '#e24b4a', color: '#fff', fontSize: 10.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px' }}>{d.unread}</span>}
    </button>
  );
}
export function BellList({ job, element }) {
  const d = useAlerts(job, element);
  useEffect(() => {
    if (d.unread) fetch('/api/card-alerts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element }) }).then(() => window.dispatchEvent(new Event(ev(job, element)))).catch(() => {});
  }, [d.unread]);
  return (
    <div style={{ padding: '8px 12px 10px', background: '#f7f5ef', borderBottom: '1px solid #efece3' }}>
      {d.items.length === 0 && <div style={{ fontSize: 12.5, color: '#8a8576' }}>No news on this card.</div>}
      {d.items.map((x) => <div key={x.id} style={{ fontSize: 12.5, color: x.fresh ? '#141413' : '#6b6757', padding: '3px 0', borderTop: '1px solid rgba(20,20,19,.07)' }}>{x.text} <span style={{ color: '#9a9686' }}>{'·'} {new Date(x.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></div>)}
    </div>
  );
}
