import './globals.css';
import { currentUser, isAdmin, canEdit } from '../lib/user';
import AiGlobal from './AiGlobal';
import MobileShell from './MobileShell';
import IdScanner from './IdScanner';
import GuidePanel from './GuidePanel';
import AlertBell from './AlertBell';
import DeskAvatar from './DeskAvatar';
import MaintOverlay from './MaintOverlay';
import { appInfo, APP_ID } from '../lib/appid';
import AppTabs from './AppTabs';
import ThemeSwitch from './ThemeSwitch';
import { darkTextCss, SINA, mixRgb, hexMix } from '../lib/theme';
const AP = appInfo();
// Look of an app deployment (step 1 of the approved UI): this app's background picture, its accent colour and glass bars/cards on the existing pages. SKIN_OFF=1 switches it off. Only Paper white is skinned for now.
const SKIN = AP && process.env.SKIN_OFF !== '1';
// every white / near-white inline background (React writes it as #hex on the server and as rgb() after the browser changes it) and the white card classes of the pages
const WHITES = [['#fff', 'rgb(255, 255, 255)'], ['#ffffff', 'rgb(255, 255, 255)'], ['white', 'white'], ['#fafbfc', 'rgb(250, 251, 252)'], ['#f7f5ef', 'rgb(247, 245, 239)'], ['#fffdf8', 'rgb(255, 253, 248)'], ['#fdfcf9', 'rgb(253, 252, 249)'], ['#faf9f5', 'rgb(250, 249, 245)'], ['#f4f3ee', 'rgb(244, 243, 238)'], ['#f1ede4', 'rgb(241, 237, 228)'], ['#eef1f3', 'rgb(238, 241, 243)'], ['#f4f6f7', 'rgb(244, 246, 247)'], ['#f7f4ea', 'rgb(247, 244, 234)'], ['#f6f4ec', 'rgb(246, 244, 236)'], ['#fffaf4', 'rgb(255, 250, 244)'], ['#fffaf2', 'rgb(255, 250, 242)'], ['#fff7ef', 'rgb(255, 247, 239)'], ['#fff6ee', 'rgb(255, 246, 238)'], ['#f3f6f7', 'rgb(243, 246, 247)'], ['#f0eee6', 'rgb(240, 238, 230)'], ['#e9e6dc', 'rgb(233, 230, 220)'], ['#e8ebf2', 'rgb(232, 235, 242)'], ['#eef8f0', 'rgb(238, 248, 240)']];
const GLASS_SEL = SKIN ? WHITES.flatMap(([h, r]) => ['background', 'background-color'].flatMap((p) => [h, r].flatMap((c) => [`body.app-skin [style*="${p}:${c};"]`, `body.app-skin [style*="${p}: ${c};"]`, `body.app-skin [style$="${p}:${c}"]`, `body.app-skin [style$="${p}: ${c}"]`]))).concat(['body.app-skin .hs .card', 'body.app-skin .hs .bar input', 'body.app-skin .hs .bar select', 'body.app-skin .ph-card', 'body.app-skin .ph-row', 'body.app-skin .ph-sec', 'body.app-skin .ph-in', 'body.app-skin .ph-btn', 'body.app-skin .ph-tabs button', 'body.app-skin .wxcap .cap', 'body.app-skin .list li', 'body.app-skin table']).join(',') : '';
const GLASS_DARK = SKIN ? GLASS_SEL.replace(/body\.app-skin /g, 'body.app-skin.app-dark ') : '';
const AC = AP ? AP.color : '#5fb3ab';
const DK = (a) => `rgba(${mixRgb(AC, 8, [38, 41, 46])},${a})`;
const LB = (a) => `rgba(${mixRgb(AC, 22, [255, 255, 255])},${a})`;
const LW = (a) => `rgba(${mixRgb(AC, 5, [240, 242, 245])},${a})`;
const LT = (a) => `rgba(${mixRgb(AC, 14, [225, 228, 231])},${a})`;
const INK = hexMix(AC, 8, [245, 247, 248]), MUT = hexMix(AC, 25, [165, 172, 178]), MUT2 = hexMix(AC, 20, [182, 188, 194]), BGD = hexMix(AC, 6, [31, 34, 38]), BGL = hexMix(AC, 6, [232, 235, 238]), DTX = hexMix(AC, 45, [24, 28, 32]), TXL = hexMix(AC, 30, [20, 24, 28]);
const WIDE = { ai: 1, field: 1, supply: 1, care: 1, safety: 1 };
const skinCss = !SKIN ? '' : `body.app-skin{--acc:${AP.color};--bgc:${BGL};min-height:100vh;min-height:100dvh;background:transparent}
body.app-skin::before{content:"";position:fixed;left:0;top:0;width:100%;height:100vh;height:100lvh;z-index:-1;pointer-events:none;background:url(/bg/${AP.id}-l.jpg) center 72%/auto 80% no-repeat}
html:has(body.app-skin){background:${BGL}!important}
@media (min-width:900px){body.app-skin::before{background-image:url(/bg/${AP.id}-${WIDE[AP.id] ? 'lw' : 'l'}.jpg);background-position:center 62%;background-size:auto 120%}}
body.app-skin .ms-top,body.app-skin .ms-tabs-wrap{background:${LT(.28)}!important;-webkit-backdrop-filter:blur(20px) saturate(1.5);backdrop-filter:blur(20px) saturate(1.5)}
body.app-skin .scroll:has(.ut){background:transparent!important;border:0!important;max-height:none!important;overflow:visible!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
body.app-skin table.ut,body.app-skin table.ut tbody{display:block;background:transparent!important;width:100%}
body.app-skin table.ut thead{display:none}
body.app-skin table.ut tr{display:flex;align-items:center;gap:8px;padding:11px 14px;border-radius:18px;margin-bottom:10px;background:rgba(255,255,255,.34);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.7)}
body.app-skin table.ut td{border:0!important;padding:0!important;flex:none;background:transparent!important;display:flex;align-items:center;gap:6px;min-width:0}
body.app-skin table.ut td:nth-child(1){width:92px;overflow:hidden;text-overflow:ellipsis}
body.app-skin table.ut td:nth-child(3){width:210px}
body.app-skin table.ut td:nth-child(4){flex:1 1 200px}
body.app-skin table.ut td:nth-child(4) input{flex:1;min-width:80px;width:auto!important}
body.app-skin table.ut td:nth-child(4) button{margin:0!important;flex:none}
body.app-skin table.ut tr{flex-wrap:wrap;row-gap:8px}
body.app-skin table.ut td:nth-child(4){flex-wrap:wrap;min-width:min(100%,300px)}
body.app-skin table.ut td:nth-child(5){gap:6px;border-left:1px solid ${LB(.65)}!important;padding-left:10px!important}
body.app-skin table.ut td:nth-child(3)>div{min-width:0!important;width:100%}
body.app-skin table.ut button,body.app-skin table.ut input,body.app-skin table.ut select{border-radius:10px;border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.5)!important;font-size:13px;padding:6px 10px;color:inherit;white-space:nowrap}
body.app-skin table.ut button{margin:0!important}
body.app-skin table.ut td:nth-child(2) select{padding:6px 8px}
body.app-skin.app-dark table.ut tr{background:${DK(.45)};border-color:rgba(255,255,255,.12)}
body.app-skin.app-dark table.ut button,body.app-skin.app-dark table.ut input,body.app-skin.app-dark table.ut select{background:rgba(255,255,255,.09)!important;border-color:rgba(255,255,255,.16);color:${INK}!important}
@media (max-width:1000px){body.app-skin table.ut tr{flex-wrap:wrap}body.app-skin table.ut td:nth-child(1){flex:1}body.app-skin table.ut td:nth-child(3),body.app-skin table.ut td:nth-child(4),body.app-skin table.ut td:nth-child(5){width:100%;flex:1 1 100%;border-left:0!important;padding-left:0!important}}
body.app-skin th{background:${LT(.34)}!important;color:${TXL}!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
body.app-skin table{background:${LW(.35)}!important}
body.app-skin td{background:transparent!important;border-bottom-color:${LB(.65)}}
body.app-skin button[style*="background:#16262e"],body.app-skin button[style*="background: rgb(22, 38, 46)"]{background:rgba(${mixRgb(AC, 80, [24, 28, 32])},.84)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
body.app-skin.app-dark{--bgc:${BGD};--ink:${INK};--mut:${MUT};--line:rgba(255,255,255,.16);color:${INK}}
body.app-skin.app-dark::before{background-image:url(/bg/${AP.id}-d.jpg)}
html:has(body.app-dark){background:${BGD}!important}
html body.app-skin .bell-pop,html body.app-skin .ms-pop{background:${BGL}!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html body.app-skin.app-dark .bell-pop,html body.app-skin.app-dark .ms-pop{background:${BGD}!important;border-color:rgba(255,255,255,.18)!important}
html body.app-skin.app-dark .bell-pop,html body.app-skin.app-dark .bell-pop *,body.app-skin.app-dark .ms-pop,body.app-skin.app-dark .ms-pop *:not(.ms-out){color:${INK}!important}
body.app-skin.app-dark .bell-pop button[type=button]:last-child{background:rgba(255,255,255,.08)!important}
@media (min-width:900px){body.app-skin.app-dark::before{background-image:url(/bg/${AP.id}-${WIDE[AP.id] ? 'dw' : 'd'}.jpg)}}
${GLASS_DARK}{background:${DK(.5)}!important;border-color:rgba(255,255,255,.12)!important;color:${INK}}
${darkTextCss().replaceAll('#e8f4f2', INK).replaceAll('#9bb6b3', MUT).replaceAll('#b5cfcc', MUT2)}
body.app-skin.app-dark a{color:color-mix(in srgb,${AP.color} 60%,#fff)}
body.app-skin.app-dark input,body.app-skin.app-dark select,body.app-skin.app-dark textarea{background:rgba(255,255,255,.08)!important;color:${INK}!important;border-color:rgba(255,255,255,.18)!important}
body.app-skin.app-dark .ms-top,body.app-skin.app-dark .ms-tabs-wrap,body.app-skin.app-dark .deskbar{background:${DK(.55)}!important;color:${INK}!important}
body.app-skin.app-dark .ms-top svg{stroke:${INK}!important}
body.app-skin.app-dark .ms-top .ms-btn,body.app-skin.app-dark .ms-top .ms-av{color:${INK}!important;background:${DK(.78)}!important;border-color:rgba(255,255,255,.2)!important;box-shadow:none!important}
body.app-skin.app-dark .deskbar a,body.app-skin.app-dark .deskbar span,body.app-skin.app-dark .deskbar svg{color:${INK}!important}
body.app-skin.app-dark th{background:${DK(.5)}!important;color:${INK}!important}
body.app-skin.app-dark table{background:${DK(.4)}!important}
body.app-skin.app-dark .ms-btn svg{stroke:${INK}}
body.app-skin .deskbar{background:${LT(.28)}!important;-webkit-backdrop-filter:blur(20px) saturate(1.5);backdrop-filter:blur(20px) saturate(1.5);color:${DTX}!important;border-bottom:1px solid ${LB(.65)};position:sticky;top:0;z-index:40;font-family:system-ui,Segoe UI,sans-serif}
body.app-skin .deskbar a,body.app-skin .deskbar span,body.app-skin .deskbar svg{color:${DTX}!important;font-weight:600}
body.app-skin .ms-bot,body.app-skin .ms-pop,body.app-skin .ms-sm,body.app-skin .ms-qr{background:${LW(.66)}!important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
body.app-skin .ms-bot::after{background:transparent!important}
body.app-skin .scroll,body.app-skin .status{background:${LW(.7)}!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
${GLASS_SEL}{background:${LW(.55)}!important;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
body.app-skin .hs .card,body.app-skin .scroll{border-color:${LB(.65)}!important}
.gf{position:relative;width:104px;height:84px;margin:0 auto}
.gl{position:absolute;inset:0;clip-path:url(#gfc);-webkit-clip-path:url(#gfc);backdrop-filter:blur(10px) saturate(1.3);-webkit-backdrop-filter:blur(10px) saturate(1.3);background:linear-gradient(135deg,rgba(255,255,255,.4),rgba(${mixRgb(AC, 60, [150, 156, 164])},.14))}
.gf .ol{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 2px 4px rgba(60,70,80,.25))}.gf .ol path{stroke:#fff;stroke-opacity:.95}
body.app-skin.app-dark .gl{background:linear-gradient(135deg,rgba(${mixRgb(AC, 25, [220, 226, 234])},.22),rgba(${mixRgb(AC, 40, [120, 130, 142])},.06))}
body.app-skin.app-dark .gf .ol{filter:drop-shadow(0 0 5px rgba(${mixRgb(AC, 30, [190, 204, 218])},.25))}body.app-skin.app-dark .gf .ol path{stroke:${INK};stroke-opacity:.6}
`;
export const metadata = {
  title: AP ? AP.name : 'Schedule Sync',
  robots: { index: false, follow: false },
  icons: AP ? { icon: [{ url: '/logos/' + AP.id + '-192.png', sizes: '192x192', type: 'image/png' }], apple: '/logos/' + AP.id + '-180.png' } : { icon: '/icons/192', apple: '/icons/180' },
  appleWebApp: { capable: true, title: AP ? AP.name : 'Schedule Sync', statusBarStyle: 'black-translucent' },
};
export const viewport = { themeColor: AP ? hexMix(AP.color, 8, [28, 31, 35]) : '#16262e', width: 'device-width', initialScale: 1, viewportFit: 'cover', maximumScale: 1, userScalable: false };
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
        {SKIN && <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><clipPath id="gfc" clipPathUnits="objectBoundingBox"><path transform="scale(0.015625 0.019231)" d="M2 8a4 4 0 0 1 4-4h16l6 6h30a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z" /></clipPath></svg>}
        {SKIN && <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('ss-theme')==='dark')document.body.classList.add('app-dark')}catch(e){}" }} />}
        {u && !u.legacy && (
          <nav className="deskbar" style={bar}>
            <a href="/" style={link}>Jobs</a>
            {isAdmin(u) && <a href="/admin" style={link}>Admin</a>}
            <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 14 }}><ThemeSwitch /><AlertBell dark /><DeskAvatar name={u.name} role={u.role} admin={isAdmin(u)} /><span style={{ opacity: 0.8 }}>{u.name} · {u.role}</span></span>
            <a href="/api/logout" style={link}>Sign out</a>
          </nav>
        )}
        {u && !u.legacy && <MobileShell name={u.name} role={u.role} admin={isAdmin(u)} noTabs={APP_ID === 'care'} />}
        {SKIN && u && !u.legacy && <AppTabs id={AP.id} color={AP.color} />}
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
