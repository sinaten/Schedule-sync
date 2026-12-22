'use client';
import { useState, useEffect } from 'react';

// Sign-in form. Look comes from the app this deployment is (logo + colour); two themes: Graphite (dark) and Paper white (light).
export default function LoginForm({ id, name, sub, color }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState('dark');
  useEffect(() => {
    let t = null;
    try { t = localStorage.getItem('ss-theme'); } catch (e) { /* ignore */ }
    if (!t) t = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    setTheme(t);
  }, []);
  const flip = (t) => { setTheme(t); try { localStorage.setItem('ss-theme', t); } catch (e) { /* ignore */ } };
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password, remember }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error || 'Login failed'); setBusy(false); return; }
      const next = new URLSearchParams(location.search).get('next') || '/';
      location.href = next.startsWith('/') && !next.startsWith('//') ? next : '/';
    } catch (e2) {
      setErr(String(e2.message || e2));
      setBusy(false);
    }
  }
  const dark = theme === 'dark';
  const v = dark ? { bg: '#151515', card: '#1e1e1e', tx: '#eeeeee', mut: '#9a9a9a', bd: '#323232', inp: '#262626' } : { bg: '#F7F6F2', card: '#ffffff', tx: '#1b1b1b', mut: '#6f6f6f', bd: '#e0ded6', inp: '#ffffff' };
  const css = `.lg{--ac:${color || '#5fb3ab'};--bg:${v.bg};--tx:${v.tx};--mut:${v.mut};--bd:${v.bd};--inp:${v.inp}}
.lg{position:fixed;inset:0;overflow:auto;background:var(--bg);color:var(--tx);display:flex;justify-content:center;font-family:system-ui,Tahoma,sans-serif;z-index:50}
.lg *{box-sizing:border-box}.lg .in{width:100%;max-width:400px;padding:18px 18px 40px}
.lg .th{display:flex;gap:6px;justify-content:flex-end}.lg .th button{border:1px solid var(--bd);background:none;color:var(--mut);padding:5px 11px;border-radius:16px;font-size:12px}.lg .th button.on{background:var(--ac);color:#10201f;border-color:var(--ac)}
.lg .logo{display:block;width:170px;height:170px;border-radius:30px;margin:10px auto 0;filter:saturate(.68) brightness(.92)}
.lg h1{text-align:center;font-size:20px;margin:10px 0 2px}.lg .sub{text-align:center;color:var(--mut);font-size:13px;margin-bottom:12px}
.lg label.l{display:block;font-size:13px;color:var(--mut);margin:12px 4px 5px}
.lg input[type=text],.lg input[type=password]{width:100%;padding:14px;border-radius:12px;border:1px solid var(--bd);background:var(--inp);color:var(--tx);font-size:16px}
.lg input:focus{outline:2px solid var(--ac);border-color:var(--ac)}
.lg .f{position:relative}.lg .eye{position:absolute;right:6px;top:6px;width:42px;height:42px;border:0;background:none;color:var(--mut);font-size:18px}
.lg .row{display:flex;justify-content:space-between;align-items:center;margin:14px 4px;font-size:14px}.lg .row label{display:flex;gap:8px;align-items:center}
.lg input[type=checkbox]{accent-color:var(--ac);width:18px;height:18px}
.lg .go{width:100%;padding:15px;border:0;border-radius:12px;background:var(--ac);color:#10201f;font-size:16px;font-weight:bold}.lg .go:disabled{opacity:.5}
.lg .note{font-size:12px;color:var(--mut);text-align:center;margin-top:14px;line-height:1.8}.lg .bad{color:#cf7268;text-align:center;margin-top:12px;font-size:14px}`;
  return (
    <div className="lg">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="in">
        <div className="th"><button type="button" className={dark ? 'on' : ''} onClick={() => flip('dark')}>Graphite</button><button type="button" className={!dark ? 'on' : ''} onClick={() => flip('light')}>Paper white</button></div>
        {id && <img className="logo" src={'/logos/' + id + '.jpg'} alt={name} />}
        <h1>{name || 'Schedule Sync'}</h1>
        {sub && <div className="sub">{sub}</div>}
        <form onSubmit={submit}>
          <label className="l" htmlFor="username">Username</label>
          <input name="username" id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoFocus />
          <label className="l" htmlFor="password">Password</label>
          <div className="f">
            <input name="password" id="password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? '🙈' : '👁'}</button>
          </div>
          <div className="row"><label><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me (30 days)</label></div>
          <button type="submit" className="go" disabled={busy || !username || !password}>{busy ? 'Signing in…' : 'Sign in'}</button>
          {err && <p className="bad">{err}</p>}
        </form>
        <div className="note">"Remember me" only keeps you signed in on this phone.<br />Your phone can save the password, the site does not.</div>
      </div>
    </div>
  );
}
