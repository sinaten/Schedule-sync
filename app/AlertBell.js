'use client';
import { useEffect, useState } from 'react';

// Top bar, every page: a bell with the number of new emails on cards. Warnings (stop, hold, delay) come first.
export default function AlertBell({ dark }) {
  const [d, setD] = useState({ count: 0, items: [] });
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const load = () => fetch('/api/mail-alerts', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) setD(j); }).catch(() => {});
  const poll = () => fetch('/api/mail-poll', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.changed) load(); }).catch(() => {});
  useEffect(() => { load(); poll(); const t = setInterval(() => { if (!document.hidden) { poll(); load(); } }, 60000); const v = () => { if (!document.hidden) load(); }; document.addEventListener('visibilitychange', v); window.addEventListener('ss-mail-read', load); return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); window.removeEventListener('ss-mail-read', load); }; }, []);
  const tick = () => fetch('/api/parcels/tick', { method: 'POST' }).catch(() => {});
  useEffect(() => { tick(); const t = setInterval(() => { if (!document.hidden) tick(); }, 60000); return () => clearInterval(t); }, []);
  const mark = (o) => fetch('/api/mail-alerts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }).catch(() => {});
  const go = async (it) => { await mark({ job: it.job, element: it.element }); location.href = '/j/' + encodeURIComponent(it.job); };
  const all = async () => { await mark({ all: true }); setD({ count: 0, items: [] }); setOpen(false); };
  const ago = (t) => { const m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 60000)); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  return (
    <>
      <button type="button" className={dark ? '' : 'ms-btn'} style={dark ? { position: 'relative', background: 'none', border: 0, cursor: 'pointer', padding: 4, display: 'inline-flex' } : { position: 'relative' }} aria-label={'Notifications' + (d.count ? ', ' + d.count + ' new' : '')} aria-expanded={open} onClick={(e) => { if (!open) { const r = e.currentTarget.getBoundingClientRect(); const vw = window.innerWidth; const w = Math.min(380, vw - 20); setPos({ top: Math.round(r.bottom + 8), bottom: Math.round(r.bottom), right: Math.round(Math.min(Math.max(10, vw - r.right - 6), vw - 10 - w)) }); load(); } setOpen(!open); }}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke={dark ? '#fff' : '#141413'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 003.4 0" /></svg>
        {d.count > 0 && <span style={{ position: 'absolute', top: -2, right: -3, minWidth: 17, height: 17, borderRadius: 9, background: '#e24b4a', color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>{d.count > 99 ? '99+' : d.count}</span>}
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', top: pos ? pos.bottom : 0, left: 0, right: 0, bottom: 0, zIndex: 90 }} />
          <div className="bell-pop" style={{ position: 'fixed', top: pos ? pos.top : 58, right: pos ? pos.right : 10, width: 'min(380px, calc(100vw - 20px))', maxHeight: '70vh', overflowY: 'auto', zIndex: 91, background: '#fff', border: '1px solid #e7e3d8', borderRadius: 12, boxShadow: '0 8px 24px rgba(20,20,19,.16)', padding: '4px 12px' }}>
            {d.parcels > 0 && <a href="/admin?tab=box" style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: '1px solid #efece3', textDecoration: 'none', color: '#141413', fontSize: 13.5 }}><span style={{ fontSize: 17 }}>{'\u{1F4E6}'}</span><span><b style={{ fontWeight: 600 }}>{d.parcels} tracking number{d.parcels > 1 ? 's' : ''}</b> found with no project yet<span style={{ display: 'block', fontSize: 12, color: '#8a8576', marginTop: 2 }}>Admin {'›'} Box {'›'} Dead letter</span></span></a>}
            {d.inspector > 0 && <a href="/admin?tab=ai" style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: '1px solid #efece3', textDecoration: 'none', color: '#141413', fontSize: 13.5 }}><span style={{ fontSize: 17 }}>{'\u{1F50D}'}</span><span><b style={{ fontWeight: 600 }}>{d.inspector} possible duplicate{d.inspector > 1 ? 's' : ''} in the settings</b><span style={{ display: 'block', fontSize: 12, color: '#8a8576', marginTop: 2 }}>Admin {'\u203a'} AI {'\u203a'} Agents {'\u203a'} Site Inspector. Only a report: nothing was changed.</span></span></a>}
            {d.items.length === 0 && !d.parcels && !d.inspector && <div style={{ padding: '14px 0', fontSize: 14, color: '#6b6757' }}>No new emails.</div>}
            {d.items.map((it) => (
              <button key={it.id} type="button" onClick={() => go(it)} style={{ display: 'flex', gap: 10, width: '100%', textAlign: 'left', padding: '10px 0', border: 0, borderBottom: '1px solid #efece3', background: 'none', font: 'inherit', cursor: 'pointer' }}>
                <span style={{ fontSize: 17 }}>{it.alert ? '⚠️' : '✉️'}</span>
                <span style={{ fontSize: 13.5, color: '#141413' }}>
                  <b style={{ fontWeight: 600 }}>{it.label || 'Card ' + it.element}</b>: {it.summary}
                  <span style={{ display: 'block', fontSize: 12, color: '#8a8576', marginTop: 2 }}>{it.job} {'·'} {it.from} {'·'} {ago(it.at)}</span>
                </span>
              </button>
            ))}
            {d.items.length > 0 && <div style={{ padding: '8px 0' }}><button type="button" onClick={all} style={{ border: '1px solid #d9d5c8', background: '#fff', borderRadius: 14, padding: '5px 12px', font: 'inherit', fontSize: 13, cursor: 'pointer' }}>Mark all as read</button></div>}
          </div>
        </>
      )}
    </>
  );
}
