import './globals.css';
import { currentUser, isAdmin, canEdit } from '../lib/user';
import AiGlobal from './AiGlobal';
import MobileShell from './MobileShell';
import IdScanner from './IdScanner';
import GuidePanel from './GuidePanel';
import AlertBell from './AlertBell';
import MaintOverlay from './MaintOverlay';
import { appInfo } from '../lib/appid';
const AP = appInfo();
// Look of an app deployment (step 1 of the approved UI): this app's background picture, its accent colour and glass bars/cards on the existing pages. SKIN_OFF=1 switches it off. Only Paper white is skinned for now.
const SKIN = AP && process.env.SKIN_OFF !== '1';
const WIDE = { ai: 1, field: 1, supply: 1, care: 1, safety: 1 };
const skinCss = !SKIN ? '' : `body.app-skin{--acc:${AP.color};background:#e8f0ef url(/bg/${AP.id}-l.jpg) center 72%/auto 80% no-repeat fixed}
html:has(body.app-skin){background:#e8f0ef!important}
@media (min-width:900px){body.app-skin{background-image:url(/bg/${AP.id}-${WIDE[AP.id] ? 'lw' : 'l'}.jpg);background-position:center 62%;background-size:auto 120%}}
body.app-skin .ms-top,body.app-skin .ms-bot,body.app-skin .ms-tabs-wrap,body.app-skin .ms-pop,body.app-skin .ms-sm,body.app-skin .ms-qr{background:rgba(255,255,255,.62)!important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
body.app-skin .ms-bot::after{background:transparent!important}
body.app-skin .scroll,body.app-skin .status{background:rgba(255,255,255,.66)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
body.app-skin [style*="background:#fff"],body.app-skin [style*="background: #fff"],body.app-skin [style*="background:#ffffff"],body.app-skin [style*="background: rgb(255, 255, 255)"],body.app-skin [style*="background-color: rgb(255, 255, 255)"],body.app-skin [style*="background:white"],body.app-skin .hs .card,body.app-skin .hs .bar input,body.app-skin .hs .bar select,body.app-skin .list li,body.app-skin table{background:rgba(255,255,255,.5)!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
body.app-skin .hs .card,body.app-skin .scroll{border-color:rgba(255,255,255,.55)!important}`;
export const metadata = {
  title: AP ? AP.name : 'Schedule Sync',
  robots: { index: false, follow: false },
  icons: AP ? { icon: [{ url: '/logos/' + AP.id + '-192.png', sizes: '192x192', type: 'image/png' }], apple: '/logos/' + AP.id + '-180.png' } : { icon: '/icons/192', apple: '/icons/180' },
  appleWebApp: { capable: true, title: AP ? AP.name : 'Schedule Sync', statusBarStyle: 'black-translucent' },
};
export const viewport = { themeColor: '#16262e', width: 'device-width', initialScale: 1, viewportFit: 'cover', maximumScale: 1, userScalable: false };
const REGISTER_SW = "if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));";
export const dynamic = 'force-dynamic';
export default async function Layout({ children }) {
  const u = await currentUser();
  const bar = { display: 'flex', gap: 16, alignItems: 'center', padding: '10px 16px', background: '#16262e', color: '#fff', fontSize: 15, flexWrap: 'wrap' };
  const link = { color: '#fff', textDecoration: 'none', fontWeight: 600 };
  return (
    <html lang="en">
      <body className={SKIN ? 'app-skin' : undefined}>
        {SKIN && <style dangerouslySetInnerHTML={{ __html: skinCss }} />}
        {u && !u.legacy && (
          <nav className="deskbar" style={bar}>
            <a href="/" style={link}>Jobs</a>
            {isAdmin(u) && <a href="/admin" style={link}>Admin</a>}
            <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 14 }}><AlertBell dark /><span style={{ opacity: 0.8 }}>{u.name} · {u.role}</span></span>
            <a href="/api/logout" style={link}>Sign out</a>
          </nav>
        )}
        {u && !u.legacy && <MobileShell name={u.name} role={u.role} admin={isAdmin(u)} />}
        {isAdmin(u) && <IdScanner />}
        <GuidePanel />
        <MaintOverlay />
        <AiGlobal edit={canEdit(u)} />
        {children}
        <script dangerouslySetInnerHTML={{ __html: REGISTER_SW }} />
      </body>
    </html>
  );
}
