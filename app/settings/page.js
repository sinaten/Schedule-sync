import { currentUser, isAdmin } from '../../lib/user';
import { appInfo } from '../../lib/appid';
export const dynamic = 'force-dynamic';

// Settings page of an app deployment (approved render): who is signed in, Admin (admins only), the look, Face ID / Fingerprint (not switched on yet) and Log out.
export default async function Settings() {
  const u = await currentUser();
  const ap = appInfo();
  const ac = ap ? ap.color : '#5fb3ab';
  const row = { display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderBottom: '1px solid rgba(0,0,0,.08)', color: 'inherit', textDecoration: 'none', fontSize: 15 };
  const card = { border: '1px solid rgba(255,255,255,.6)', borderRadius: 18, overflow: 'hidden', marginBottom: 14, background: 'rgba(255,255,255,.5)', WebkitBackdropFilter: 'blur(12px)', backdropFilter: 'blur(12px)' };
  const sub = { marginLeft: 'auto', fontSize: 12, opacity: 0.65 };
  return (
    <main style={{ maxWidth: 560, margin: '0 auto', padding: '18px 16px 40px' }}>
      <h1 style={{ fontSize: 22, margin: '8px 4px 14px', color: ac }}>Settings</h1>
      <div style={card}>
        <div style={row}><b>{u && u.name ? u.name : 'Signed in'}</b><span style={sub}>{u ? u.role : ''}{ap ? ' · ' + ap.name : ''}</span></div>
        {isAdmin(u) && <a href="/admin" style={row}>Admin<span style={sub}>users, jobs, rules</span></a>}
      </div>
      <div style={card}>
        <div style={row}>Theme<span style={sub}>Paper white (Graphite is coming to the pages)</span></div>
        <div style={row}>Fingerprint / Face ID<span style={sub}>not switched on yet</span></div>
        <div style={{ ...row, borderBottom: 0 }}>Remember me<span style={sub}>30 days, chosen at sign-in</span></div>
      </div>
      <div style={card}>
        <a href="/api/logout" style={{ ...row, borderBottom: 0, color: '#cf7268', fontWeight: 600 }}>Log out</a>
      </div>
    </main>
  );
}
