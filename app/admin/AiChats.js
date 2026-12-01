'use client';
import { useEffect, useState } from 'react';

// Admin > AI > Chats: Sina conversations kept on the server (text only), tied to the issue card they made. View, delete one, or delete all.
const pill = { border: '1px solid #d5dce0', background: '#fff', borderRadius: 8, padding: '4px 10px', font: 'inherit', fontSize: 12.5, cursor: 'pointer' };
export default function AiChats() {
  const [rows, setRows] = useState(null);
  const [view, setView] = useState('');
  const [lines, setLines] = useState([]);
  const [msg, setMsg] = useState('');
  const load = () => fetch('/api/admin/ai-chats', { cache: 'no-store' }).then((r) => r.json()).then((j) => setRows(j.chats || [])).catch(() => setMsg('Could not load'));
  useEffect(() => { load(); }, []);
  const open = async (sid) => { if (view === sid) { setView(''); return; } setView(sid); setLines([]); const j = await fetch('/api/admin/ai-chats?sid=' + encodeURIComponent(sid), { cache: 'no-store' }).then((r) => r.json()).catch(() => ({})); setLines(j.lines || []); };
  const del = async (sid) => { if (!window.confirm('Delete this conversation? It cannot be undone.')) return; await fetch('/api/admin/ai-chats?sid=' + encodeURIComponent(sid), { method: 'DELETE' }); setView(''); load(); };
  const delAll = async () => { if (!window.confirm('Delete ALL saved conversations? It cannot be undone.')) return; await fetch('/api/admin/ai-chats?all=1', { method: 'DELETE' }); setView(''); load(); setMsg('All deleted'); setTimeout(() => setMsg(''), 2000); };
  if (!rows) return <p className="muted" style={{ fontSize: 13 }}>{msg || 'Loading…'}</p>;
  return (
    <div>
      <p style={{ fontSize: 12.5, color: '#8a979d', margin: '0 0 8px' }}>Each line is saved when it ends (text only). A conversation stays tied to its issue card. Ones with no card are removed after 90 days.</p>
      {rows.length === 0 && <div style={{ border: '1px dashed #d5dce0', borderRadius: 12, padding: 14, color: '#6b7a82', fontSize: 14 }}>No conversations yet.</div>}
      {rows.map((c) => (
        <div key={c.sid} style={{ border: '1px solid #e6eaed', borderRadius: 10, marginBottom: 6, background: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', flexWrap: 'wrap', fontSize: 13 }}>
            <b>{c.card || 'No card'}</b><span style={{ color: '#5d6f77' }}>{c.username} · {c.job || '-'} · {c.n} lines</span>
            <span style={{ color: '#8a979d', fontSize: 12 }}>{new Date(c.last).toLocaleString()}</span>
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}><button type="button" style={pill} onClick={() => open(c.sid)}>{view === c.sid ? 'Hide' : 'View'}</button><button type="button" style={{ ...pill, color: '#c0392b' }} onClick={() => del(c.sid)}>Delete</button></span>
          </div>
          {view === c.sid && (
            <div style={{ borderTop: '1px solid #eef1f3', padding: '8px 12px', maxHeight: 320, overflow: 'auto', fontSize: 13, background: '#fafbfc' }}>
              {lines.map((l, i) => (l.role === 'draft' ? null : <p key={i} style={{ margin: '0 0 6px' }}><b style={{ color: l.role === 'user' ? '#0e7c86' : '#5b3fd0' }}>{l.role === 'user' ? 'Person' : 'Sina'}:</b> {l.content}</p>))}
            </div>
          )}
        </div>
      ))}
      {rows.length > 0 && <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}><button type="button" style={{ ...pill, color: '#c0392b' }} onClick={delAll}>Delete all</button><span style={{ fontSize: 13, color: '#45565e' }}>{msg}</span></div>}
    </div>
  );
}
