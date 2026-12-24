'use client';
import { useEffect, useState } from 'react';

// Sun / moon switch (approved render) for the top bar of the app deployments. Saves the choice in this browser (ss-theme, same key as the login page) and puts class app-dark on the page.
// It shows nothing on the old full site (no app-skin).
export default function ThemeSwitch() {
  const [on, setOn] = useState(false);
  const [m, setM] = useState('light');
  useEffect(() => {
    if (!document.body.classList.contains('app-skin')) return;
    setOn(true);
    let t = 'light';
    try { t = localStorage.getItem('ss-theme') === 'dark' ? 'dark' : 'light'; } catch (e) { /* ignore */ }
    setM(t);
    document.body.classList.toggle('app-dark', t === 'dark');
  }, []);
  if (!on) return null;
  const flip = () => {
    const t = m === 'dark' ? 'light' : 'dark';
    setM(t);
    document.body.classList.toggle('app-dark', t === 'dark');
    try { localStorage.setItem('ss-theme', t); } catch (e) { /* ignore */ }
  };
  const css = `.tsw{position:relative;display:flex;align-items:center;width:68px;height:34px;border:2px solid #1d2b2a;border-radius:20px;cursor:pointer;color:#1d2b2a;margin:0 8px 0 4px;padding:0;background:none;flex:none}
.tsw .k{position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:color-mix(in srgb,var(--acc) 38%,transparent);transition:left .25s}
.tsw.d .k{left:35px}
.tsw svg{position:relative;z-index:1;width:24px;height:24px;margin:0 5px 0 3px}.tsw svg+svg{margin:0 0 0 4px}
.tsw .su{color:#1d2b2a}.tsw .mo{color:#777}.tsw.d .su{color:#777}.tsw.d .mo{color:#1d2b2a}
.tsw .g{position:absolute;left:-6px;right:-6px;bottom:-9px;height:5px;background:radial-gradient(ellipse at center,#fff 0,color-mix(in srgb,var(--acc) 70%,#fff) 18%,color-mix(in srgb,var(--acc) 55%,transparent) 40%,transparent 72%);pointer-events:none}
body.app-dark .tsw{border-color:color-mix(in srgb,var(--acc) 25%,#e6e8ea)}body.app-dark .tsw .su,body.app-dark .tsw .mo{color:color-mix(in srgb,var(--acc) 20%,#8a9096)}body.app-dark .tsw.d .mo,body.app-dark .tsw:not(.d) .su{color:#eef0f2}`;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <button type="button" className={'tsw' + (m === 'dark' ? ' d' : '')} onClick={flip} aria-label={m === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
        <span className="k" />
        <svg className="su" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="16" cy="16" r="5.5" /><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M7.5 24.5l2.1-2.1M22.4 9.6l2.1-2.1" /></svg>
        <svg className="mo" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 20.5A9 9 0 0111.5 10 9 9 0 1022 20.5z" /></svg>
        <span className="g" />
      </button>
    </>
  );
}
