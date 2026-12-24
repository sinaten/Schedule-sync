'use client';
import { useState } from 'react';

// Profile circle for the desktop/tablet top bar (same menu as the phone): to the right of the notification bell.
function initials(n) {
  const p = String(n || '').trim().split(/[\s._-]+/).filter(Boolean);
  return (p.length > 1 ? p[0][0] + p[1][0] : (p[0] || '?')[0]).toUpperCase();
}
export default function DeskAvatar({ name, role, admin }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const toggle = (e) => {
    if (!open) { const r = e.currentTarget.getBoundingClientRect(); const vw = window.innerWidth; setPos({ top: Math.round(r.bottom + 8), bottom: Math.round(r.bottom), right: Math.max(10, Math.round(vw - r.right - 6)) }); }
    setOpen(!open);
  };
  const item = { display: 'block', padding: '11px 14px', fontSize: 15, color: '#141413', textDecoration: 'none', borderRadius: 12 };
  return (
    <>
      <button type="button" aria-label="Profile and settings" aria-expanded={open} onClick={toggle} style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid currentColor', background: 'rgba(255,255,255,.14)', color: 'inherit', font: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>{initials(name)}</button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', top: pos ? pos.bottom : 0, left: 0, right: 0, bottom: 0, zIndex: 90 }} />
          <div className="bell-pop" style={{ position: 'fixed', top: pos ? pos.top : 50, right: pos ? pos.right : 10, width: 240, zIndex: 91, background: '#fff', border: '1px solid #e7e3d8', borderRadius: 18, boxShadow: '0 12px 36px rgba(20,20,19,.18)', padding: 8 }}>
            <div style={{ padding: '8px 14px 10px', display: 'flex', flexDirection: 'column', color: '#141413' }}><b style={{ fontSize: 15 }}>{name}</b><span style={{ fontSize: 12.5, opacity: 0.7 }}>{role}</span></div>
            <div style={{ height: 1, background: 'rgba(128,128,128,.25)', margin: '2px 6px 4px' }} />
            {admin && <a href="/admin" style={item}>Admin</a>}
            <a href="/" style={item}>Jobs</a>
            <div style={{ height: 1, background: 'rgba(128,128,128,.25)', margin: '4px 6px' }} />
            <a href="/api/logout" style={{ ...item, color: '#b3402a' }}>Sign out</a>
          </div>
        </>
      )}
    </>
  );
}
