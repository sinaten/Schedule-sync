'use client';
import { hexMix } from '../../lib/theme';
import { useState, useEffect, useRef, useCallback } from 'react';

// Sign-in page of an app deployment (approved render "login21", 22 Dec 2026).
// One big sphere (the app logo) behind a glass card; Dark mode / Light mode switch on top; fits any screen without scrolling; starts below the notch.
// The sphere is drawn twice: sharp outside the card, blurred inside the card (a normal backdrop blur mirrors the picture and makes extra gears).
export default function LoginForm({ id, name, color }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [clip, setClip] = useState({ a: '', b: '' });
  const cardRef = useRef(null);
  const rootRef = useRef(null);

  useEffect(() => {
    let t = null;
    try { t = localStorage.getItem('ss-theme'); } catch (e) { /* ignore */ }
    if (t !== 'light' && t !== 'dark') t = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    setTheme(t);
  }, []);
  const flip = (t) => { setTheme(t); try { localStorage.setItem('ss-theme', t); } catch (e) { /* ignore */ } };

  const measure = useCallback(() => {
    const c = cardRef.current, p = rootRef.current;
    if (!c || !p) return;
    const pr = p.getBoundingClientRect(), cr = c.getBoundingClientRect();
    const x = cr.left - pr.left, y = cr.top - pr.top, w = cr.width, h = cr.height, W = pr.width, H = pr.height, r = 22;
    const rr = `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    setClip({ a: `path(evenodd,'M0 0H${W}V${H}H0Z ${rr}')`, b: `path('${rr}')` });
  }, []);
  useEffect(() => {
    measure();
    const t = setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && cardRef.current) { ro = new ResizeObserver(measure); ro.observe(cardRef.current); }
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); if (ro) ro.disconnect(); };
  }, [measure, theme, err]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    setInfo('');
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
  const ac = color || '#5fb3ab';
  const T = (pct, base) => hexMix(ac, pct, base);
  const v = dark
    ? { txt: T(6, [240, 243, 245]), mut: T(14, [160, 170, 178]), card: 'rgba(20,26,28,.14)', bd: 'rgba(255,255,255,.14)', inp: 'rgba(255,255,255,.05)', on: '#0b1112', bgc: T(8, [2, 6, 8]) }
    : { txt: T(10, [22, 26, 30]), mut: T(12, [84, 94, 104]), card: 'rgba(255,255,255,.16)', bd: 'rgba(0,0,0,.12)', inp: 'rgba(255,255,255,.32)', on: '#ffffff', bgc: T(8, [222, 227, 231]) };
  const css = `.lg{--ac:${ac};--txt:${v.txt};--mut:${v.mut};--card:${v.card};--bd:${v.bd};--in:${v.inp};--on:${v.on};--bgc:${v.bgc}}
.lg{position:fixed;inset:0;z-index:50;overflow:hidden;container-type:size;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;font-family:system-ui,Segoe UI,Tahoma,sans-serif;color:var(--txt);
background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--ac) 16%,var(--bgc)),var(--bgc) 72%);
padding:max(clamp(34px,7.2cqh,58px),calc(env(safe-area-inset-top) + 14px)) 0 max(clamp(14px,3.4cqh,30px),calc(env(safe-area-inset-bottom) + 8px))}
.lg *{box-sizing:border-box}
.lg .L1,.lg .L2{position:absolute;inset:0;pointer-events:none}.lg .L2{filter:blur(16px)}
.lg .orb{position:absolute;left:50%;top:50%;width:min(108cqw,62cqh);height:min(108cqw,62cqh);transform:translate(-50%,-50%);border-radius:50%;background:url(/logos/${id}-orb.png) center/126% no-repeat;opacity:.42;box-shadow:0 0 80px color-mix(in srgb,var(--ac) 40%,transparent)}
@media (min-width:900px) and (orientation:landscape){.lg .orb{width:min(${id === 'field' ? 99 : 90}cqw,${id === 'field' ? 79.2 : 72}cqh);height:min(${id === 'field' ? 99 : 90}cqw,${id === 'field' ? 79.2 : 72}cqh)}.lg{padding-top:max(clamp(18px,4.5cqh,34px),calc(env(safe-area-inset-top) + 10px))}}
.lg .tog{position:relative;display:flex;background:var(--card);border:1px solid var(--bd);border-radius:99px;padding:3px;margin-bottom:clamp(8px,2.2cqh,18px);flex:none}
.lg .tog button{border:0;background:none;color:var(--mut);padding:clamp(4px,.9cqh,7px) 18px;border-radius:99px;font-size:13px;font-family:inherit}
.lg .tog button.on{background:var(--ac);color:var(--on);font-weight:600}
.lg .card{position:relative;width:min(92%,380px);flex:1;min-height:0;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(10px,2.6cqh,26px) 24px;border-radius:22px;background:var(--card);border:1px solid var(--bd)}
@media (min-width:700px){.lg .card{width:420px;max-height:660px}}
.lg h1{margin:4px 0 0;text-align:center;font-size:clamp(17px,2.9cqh,22px);color:var(--ac)}
.lg label.l{display:block;font-size:clamp(10px,1.5cqh,12px);color:var(--mut);margin:0 0 3px}
.lg .f{position:relative}
.lg input[type=text],.lg input[type=password]{width:100%;height:clamp(34px,5.8cqh,46px);padding:0 14px;border-radius:12px;border:1px solid var(--bd);background:var(--in);color:var(--txt);font-size:16px;font-family:inherit}
.lg input[type=text]:focus,.lg input[type=password]:focus{outline:0;border-color:var(--ac);box-shadow:0 0 0 2px color-mix(in srgb,var(--ac) 35%,transparent)}
.lg input:-webkit-autofill,.lg input:-webkit-autofill:hover,.lg input:-webkit-autofill:focus{-webkit-text-fill-color:var(--txt);caret-color:var(--txt);-webkit-box-shadow:0 0 0 100px ${dark ? '#172224' : '#e3eeec'} inset;box-shadow:0 0 0 100px ${dark ? '#172224' : '#e3eeec'} inset;transition:background-color 600000s 0s}
.lg .eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:40px;height:34px;border:0;background:none;color:var(--mut);font-size:17px}
.lg .rm{display:flex;gap:10px;align-items:center;font-size:13px;color:var(--mut);height:clamp(34px,5.8cqh,46px);padding:0 12px;border-radius:12px;background:var(--in);border:1px solid var(--ac);box-shadow:0 0 0 2px color-mix(in srgb,var(--ac) 35%,transparent);cursor:pointer}
.lg .rm input{accent-color:var(--ac);width:16px;height:16px;margin:0}
.lg .go,.lg .fid{width:100%;height:clamp(36px,6cqh,48px);border-radius:12px;font-size:15px;font-family:inherit;display:flex;align-items:center;justify-content:center;gap:8px}
.lg .go{border:0;background:var(--ac);color:var(--on);font-weight:700}.lg .go:disabled{opacity:.5}
.lg .fid{margin-top:clamp(5px,1.2cqh,10px);border:1px solid var(--ac);background:var(--in);color:var(--ac);font-weight:600;font-size:14px;white-space:nowrap}
.lg .note{font-size:clamp(9px,1.4cqh,11px);color:var(--mut);text-align:center;line-height:1.5}
.lg .bad{color:#cf7268;text-align:center;font-size:13px;margin:6px 0 0}.lg .inf{color:var(--mut);text-align:center;font-size:12px;margin:6px 0 0}`;

  return (
    <div className="lg" ref={rootRef}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="L1" style={{ clipPath: clip.a || undefined }}><div className="orb" /></div>
      <div className="L2" style={{ clipPath: clip.b || undefined }}><div className="orb" /></div>
      <div className="tog">
        <button type="button" className={dark ? 'on' : ''} onClick={() => flip('dark')}>Dark mode</button>
        <button type="button" className={!dark ? 'on' : ''} onClick={() => flip('light')}>Light mode</button>
      </div>
      <form className="card" ref={cardRef} onSubmit={submit}>
        <h1>{name || 'Schedule Sync'}</h1>
        <div>
          <label className="l" htmlFor="username">Username</label>
          <input name="username" id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" autoFocus />
        </div>
        <div>
          <label className="l" htmlFor="password">Password</label>
          <div className="f">
            <input name="password" id="password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            <button type="button" className="eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{show ? (<><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>) : (<><path d="M3 12s3.6-5 9-5 9 5 9 5" /><path d="M6 15.2l-1.6 2M12 17v2.4M18 15.2l1.6 2" /></>)}</svg></button>
          </div>
        </div>
        <label className="rm"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me (30 days)</label>
        <div>
          <button type="submit" className="go" disabled={busy || !username || !password}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <button type="button" className="fid" onClick={() => setInfo('Face ID / Fingerprint is not switched on yet. Sign in with your password for now.')}>☺ Sign in with Face ID / Fingerprint</button>
          {err && <p className="bad">{err}</p>}
          {info && !err && <p className="inf">{info}</p>}
        </div>
        <div className="note">"Remember me" only keeps you signed in on this device.<br />Your phone can save the password, the site does not.</div>
      </form>
    </div>
  );
}
