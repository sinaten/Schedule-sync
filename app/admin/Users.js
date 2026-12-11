'use client';
import { useEffect, useState, useCallback } from 'react';

const ROLE_HELP = { admin: 'Sees everything and manages users', editor: 'Sees chosen jobs and can edit tables', viewer: 'Sees chosen jobs, read only' };

function JobPicker({ all, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const set = new Set(value);
  const toggle = (j) => { const n = new Set(set); n.has(j) ? n.delete(j) : n.add(j); onChange([...n]); };
  if (!all.length) return <span className="muted">No jobs yet</span>;
  const shown = all.filter((j) => j.toLowerCase().includes(q.trim().toLowerCase()));
  const n = value.length;
  const summary = n === 0 ? 'None selected' : n <= 2 ? value.join(', ') : n + ' of ' + all.length + ' selected';
  return (
    <div style={{ minWidth: 200, maxWidth: 320 }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '8px 10px', fontSize: 15, background: '#fff', border: '1px solid #cfd8dc', borderRadius: 8, cursor: 'pointer', textAlign: 'left' }}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{summary}</span>
        <span aria-hidden="true" style={{ flex: 'none', transition: 'transform .15s', transform: open ? 'rotate(180deg)' : 'none' }}>▾</span>
      </button>
      {open && (
        <div style={{ marginTop: 4, border: '1px solid #cfd8dc', borderRadius: 8, background: '#fff', overflow: 'hidden' }}>
          <input type="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: '100%', padding: '9px 10px', fontSize: 15, border: 0, borderBottom: '1px solid #e3e8ea', boxSizing: 'border-box', outline: 'none' }} />
          <div style={{ maxHeight: 220, overflowY: 'auto' }}>
            {shown.map((j) => (
              <label key={j} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderBottom: '1px solid #f0f3f4', cursor: 'pointer' }}>
                <input type="checkbox" checked={set.has(j)} onChange={() => toggle(j)} style={{ width: 18, height: 18 }} />
                <span>{j}</span>
              </label>
            ))}
            {shown.length === 0 && <div className="muted" style={{ padding: 12 }}>No match</div>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Users() {
  const [d, setD] = useState(null);
  const [msg, setMsg] = useState('');
  const [nu, setNu] = useState({ username: '', password: '', role: 'viewer', jobs: [] });
  const [pw, setPw] = useState({});
  const [show, setShow] = useState({});
  const [last, setLast] = useState(null);
  const [saved, setSaved] = useState({});
  const [seen, setSeen] = useState({});
  const gen = () => { const a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = new Uint32Array(12); crypto.getRandomValues(b); return Array.from(b, (x) => a[x % a.length]).join(''); };
  const copyPw = async (t) => { try { await navigator.clipboard.writeText(t); setMsg('Password copied'); } catch (e) { prompt('Copy this password:', t); } };
  const load = useCallback(async () => {
    const r = await fetch('/api/admin/users', { cache: 'no-store' });
    if (r.ok) setD(await r.json()); else setMsg('Could not load users (' + r.status + ')');
    try { const q = await fetch('/api/admin/users?reveal=__all', { cache: 'no-store' }); if (q.ok) setSaved((await q.json()).saved || {}); } catch (e) {}
  }, []);
  useEffect(() => { load(); }, [load]);

  async function save(u) {
    setMsg('Saving…');
    const r = await fetch('/api/admin/users', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(u) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? 'Saved' : j.error || 'Failed (' + r.status + ')');
    if (r.ok) await load();
    return r.ok;
  }
  async function reveal(name) {
    const r = await fetch('/api/admin/users?reveal=' + encodeURIComponent(name), { cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (j && j.password) { setLast({ user: name, pw: j.password }); setMsg(''); } else setMsg('No saved password for ' + name + ' yet. Set a new one once and it will be kept.');
  }
  async function del(name) {
    if (!confirm('Delete user ' + name + '?')) return;
    const r = await fetch('/api/admin/users?username=' + encodeURIComponent(name), { method: 'DELETE' });
    setMsg(r.ok ? 'Deleted ' + name : 'Failed (' + r.status + ')');
    await load();
  }
  async function share(name) {
    const url = location.origin + '/login';
    const text = name ? 'You are invited to Schedule Sync.\nOpen: ' + url + '\nUsername: ' + name + '\n(I will send your password separately.)' : 'Schedule Sync: ' + url;
    try {
      if (navigator.share) { await navigator.share({ title: 'Schedule Sync invite', text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); setMsg('Invite copied - paste it in a message'); } catch (e) { prompt('Copy this invite:', text); }
  }
  if (!d) return <p className="muted">{msg || 'Loading…'}</p>;
  const cell = { padding: '8px 6px', verticalAlign: 'top', borderTop: '1px solid #cfd8dc' };
  const inp = { padding: '8px', fontSize: 15, boxSizing: 'border-box' };
  return (
    <>
      <p className="muted">Owner account: <b>{d.owner}</b> (set in Vercel, always an admin). {msg && <b style={{ marginLeft: 8 }}>{msg}</b>}</p>
      <p><button style={{ padding: '8px 14px', fontSize: 15 }} onClick={() => share('')}>🔗 Share / copy site link</button></p>
      {last && <p style={{ background: '#e8f5e9', border: '1px solid #a5d6a7', borderRadius: 8, padding: '8px 10px' }}>Password for <b>{last.user}</b>: <b style={{ fontFamily: 'monospace', fontSize: 16 }}>{last.pw}</b> <button style={{ marginLeft: 8 }} onClick={() => copyPw(last.pw)}>Copy</button> <button onClick={() => setLast(null)}>Hide</button></p>}
      <div className="scroll">
        <table style={{ width: '100%' }}>
          <thead><tr><th>User</th><th>Role</th><th>Jobs they can open</th><th>Saved password</th><th>New password</th><th></th></tr></thead>
          <tbody>
            {d.users.map((u) => (
              <tr key={u.username}>
                <td style={cell}><b>{u.username}</b></td>
                <td style={cell}>
                  <select style={inp} value={u.role} onChange={(e) => save({ ...u, role: e.target.value })} title={ROLE_HELP[u.role]}>
                    <option value="admin">admin</option><option value="editor">editor</option><option value="viewer">viewer</option>
                  </select>
                </td>
                <td style={cell}>{u.role === 'admin' ? <span className="muted">All jobs</span> : <JobPicker all={d.jobs} value={u.jobs || []} onChange={(jobs) => save({ ...u, jobs })} />}</td>
                <td style={cell}>
                  {saved[u.username] ? (
                    <span><b style={{ fontFamily: 'monospace' }}>{seen[u.username] ? saved[u.username] : '••••••••'}</b>
                      <button style={{ marginLeft: 6 }} title="Show / hide" onClick={() => setSeen({ ...seen, [u.username]: !seen[u.username] })}>👁</button>
                      <button style={{ marginLeft: 4 }} onClick={() => copyPw(saved[u.username])}>Copy</button></span>
                  ) : <span className="muted">not saved - set one</span>}
                </td>
                <td style={cell}>
                  <input style={{ ...inp, width: 150 }} type={show[u.username] ? 'text' : 'password'} placeholder="leave empty" value={pw[u.username] || ''} onChange={(e) => setPw({ ...pw, [u.username]: e.target.value })} />
                  <button style={{ marginLeft: 4 }} title="Show / hide" onClick={() => setShow({ ...show, [u.username]: !show[u.username] })}>👁</button>
                  <button style={{ marginLeft: 4 }} title="Make a random password" onClick={() => { setPw({ ...pw, [u.username]: gen() }); setShow({ ...show, [u.username]: true }); }}>Make</button>
                  <button style={{ marginLeft: 6 }} disabled={!pw[u.username]} onClick={async () => { const p = pw[u.username]; if (await save({ ...u, password: p })) { setPw({ ...pw, [u.username]: '' }); setLast({ user: u.username, pw: p }); } }}>Set</button>
                </td>
                <td style={cell}><button onClick={() => reveal(u.username)} title="Show the password you set">🔑 Show</button> <button onClick={() => share(u.username)} title="Share invite link">🔗 Invite</button> <button onClick={() => del(u.username)}>Delete</button></td>
              </tr>
            ))}
            {d.users.length === 0 && <tr><td colSpan={6} style={cell} className="muted">No other users yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <h2 style={{ marginTop: 28 }}>Add a user</h2>
      <div style={{ display: 'grid', gap: 10, maxWidth: 560 }}>
        <input style={inp} placeholder="Username" autoCapitalize="none" value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} />
        <div style={{ display: 'flex', gap: 6 }}>
          <input style={{ ...inp, flex: 1 }} type={show.__new ? 'text' : 'password'} placeholder="Password (8+ characters)" value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} />
          <button title="Show / hide" onClick={() => setShow({ ...show, __new: !show.__new })}>👁</button>
          <button title="Make a random password" onClick={() => { setNu({ ...nu, password: gen() }); setShow({ ...show, __new: true }); }}>Make</button>
        </div>
        <select style={inp} value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}>
          <option value="viewer">viewer – {ROLE_HELP.viewer}</option>
          <option value="editor">editor – {ROLE_HELP.editor}</option>
          <option value="admin">admin – {ROLE_HELP.admin}</option>
        </select>
        {nu.role !== 'admin' && <div><div className="muted" style={{ marginBottom: 4 }}>Jobs they can open</div><JobPicker all={d.jobs} value={nu.jobs} onChange={(jobs) => setNu({ ...nu, jobs })} /></div>}
        <button style={{ padding: '10px 18px', fontSize: 16, justifySelf: 'start' }} disabled={!nu.username || nu.password.length < 8} onClick={async () => { { const p = nu.password, n = nu.username; if (await save(nu)) { setNu({ username: '', password: '', role: 'viewer', jobs: [] }); setLast({ user: n, pw: p }); } } }}>Add user</button>
      </div>
    </>
  );
}
