'use client';
import { useEffect, useState } from 'react';
import { SINA, mixRgb, hexMix } from '../lib/theme';
import MaintSearch from './MaintSearch';

// Bottom bar of an app deployment (approved render): Home, Search, Sina AI, Scan QR, Settings.
// Phone and tablet: full-width glass bar. Laptop / desktop: floating glass dock in the middle.
// The old round buttons (refresh page / refresh model / save) are hidden by CSS in app deployments; Save stays as a small glass button above the bar so nothing is lost.
export default function AppTabs({ id, color }) {
  const [path, setPath] = useState('/');
  const [sOpen, setSOpen] = useState(false);
  useEffect(() => { const f = (e) => setSOpen(!!e.detail); window.addEventListener('maint-search-state', f); return () => window.removeEventListener('maint-search-state', f); }, []);
  useEffect(() => {
    setPath(location.pathname);
    const f = () => {
      if (location.hash === '#search') {
        const el = document.querySelector('.hs .bar input') || document.querySelector('input[type=search]') || document.querySelector('input[type=text]');
        if (el) { el.focus(); try { el.scrollIntoView({ block: 'center' }); } catch (e) { /* ignore */ } }
      }
    };
    f();
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const img = (n) => ({ backgroundImage: 'url(/tabs/' + id + '-' + n + '-light.png)' });
  const search = { backgroundImage: 'url(/tabs/star-light.png),url(/tabs/' + id + '-search-light.png)', backgroundSize: '34% auto,100% 100%', backgroundPosition: '41% 31%,center' };
  const onSearch = (e) => {
    if (location.pathname === '/') { e.preventDefault(); location.hash = '#search'; window.dispatchEvent(new HashChangeEvent('hashchange')); }
  };
  const on = (p) => (p === '/' ? path === '/' : path.startsWith(p));
  const css = `.at{--ac:${color};--lab:color-mix(in srgb,${color} 70%,${hexMix(color, 20, [14, 16, 18])});position:fixed;z-index:45;left:0;right:0;bottom:0;display:flex;padding:8px 4px max(env(safe-area-inset-bottom),12px);background:rgba(${mixRgb(color, 14, [225, 228, 231])},.26);-webkit-backdrop-filter:blur(20px) saturate(1.5);backdrop-filter:blur(20px) saturate(1.5);border-top:1px solid rgba(${mixRgb(color, 22, [255, 255, 255])},.65);font-family:system-ui,Segoe UI,Tahoma,sans-serif}
.at>*{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:2px;font-size:12px;font-weight:500;color:var(--lab);text-decoration:none;background:none;border:0;padding:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.at>.on{font-weight:400}
.at>.lit{font-weight:700;color:var(--ac)}.at>.lit i{filter:drop-shadow(0 0 7px var(--ac)) saturate(1.5)}
.at i{display:block;width:42px;height:46px;background:center/contain no-repeat;flex:none}
.at .ai{color:${SINA.light};font-weight:500}.at .ai i{width:44px}
.at-save{position:fixed;z-index:44;right:max(14px,env(safe-area-inset-right));bottom:calc(86px + env(safe-area-inset-bottom));width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:${color};display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer;box-shadow:0 4px 14px rgba(20,20,19,.12)}
@media (min-width:900px){.at{left:50%;right:auto;transform:translateX(-50%);width:560px;bottom:16px;border:1px solid rgba(${mixRgb(color, 22, [255, 255, 255])},.65);border-radius:22px;padding:8px 8px 10px;box-shadow:0 10px 30px rgba(20,20,19,.18)}.at-save{bottom:100px}}
body.app-dark .at{background:rgba(${mixRgb(color, 12, [14, 16, 18])},.55);border-color:rgba(255,255,255,.12)}body.app-dark .at>*{color:color-mix(in srgb,var(--ac) 60%,#fff)}body.app-dark .at .ai{color:${SINA.dark}}body.app-dark .at .ai i{background-image:url(/tabs/sina-dark.png)!important}body.app-dark .at i{filter:brightness(1.35)}body.app-dark .at .ai i{filter:drop-shadow(0 0 3px ${SINA.dark}) brightness(1.25)!important}
body.app-skin .ms-bot{display:none!important}
body.app-skin{padding-bottom:calc(96px + env(safe-area-inset-bottom))!important}`;
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <nav className="at" aria-label="Main">
        <a href="/" className={on('/') ? 'on' : ''}><i style={img('home')} />Home</a>
        {id === 'care' ? (<button type="button" className={sOpen ? 'lit' : ''} onClick={() => window.dispatchEvent(new Event('maint-search-toggle'))}><i className="s" style={search} />Search</button>) : (<a href="/#search" onClick={onSearch}><i className="s" style={search} />Search</a>)}
        <button type="button" className="ai" onClick={() => window.dispatchEvent(new Event('ss-guide'))}><i style={{ backgroundImage: 'url(/tabs/sina-light.png)' }} />Sina AI</button>
        <a href="/scan" className={on('/scan') ? 'on' : ''}><i style={img('scan')} />Scan QR</a>
        <a href="/settings" className={on('/settings') ? 'on' : ''}><i style={img('gear')} />Settings</a>
      </nav>
      {id === 'care' && <MaintSearch />}
    </>
  );
}
