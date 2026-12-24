// Which app this deployment is. One code base, one database; each Vercel project sets APP_ID (field, office, supply, care, safety, ai).
// APP_ID empty = the full site exactly as before (nothing is hidden).
export const APP_ID = (process.env.APP_ID || '').trim().toLowerCase();

export const APPS = {
  field:  { name: 'Sina Field', fa: 'میدانی',            color: '#6f94c9' },
  office: { name: 'Sina Matrix', fa: 'دفتری',             color: '#5fb3ab' },
  supply: { name: 'Sina Supply', fa: 'خرید و لجستیک',     color: '#d49a52' },
  care:   { name: 'Sina Maint', fa: 'تعمیر و آموزش',     color: '#7d8a99' },
  safety: { name: 'Sina Safety', fa: 'ایمنی سایت',        color: '#cf7268' },
  ai:     { name: 'Sina AI',   fa: 'هوش مصنوعی',        color: '#9a90d6' },
};
export const appInfo = () => (APPS[APP_ID] ? { ...APPS[APP_ID], id: APP_ID } : null);

// Page paths each app may open (a path matches itself and anything under it). Admin pages are open in every app on purpose: admins get everything everywhere.
// This list is the single place to change which page belongs to which app.
const PAGES = {
  field:  ['/', '/j', '/capture', '/scan', '/media', '/q', '/cv', '/s', '/admin', '/models'],
  office: ['/', '/j', '/media', '/s', '/admin', '/models'],
  supply: ['/', '/j', '/admin', '/models'],
  care:   ['/', '/j', '/maint', '/admin', '/models'],
  safety: ['/', '/j', '/admin', '/models'],
  ai:     ['/', '/j', '/admin', '/models'],
};
// Always open in every app (login, public links, files, add-in, cron, API).
const ALWAYS = ['/scan', '/settings', '/login', '/qr', '/share', '/guide', '/scenario', '/icons', '/logos', '/bg', '/tabs', '/manifest.webmanifest', '/sw.js', '/robots.txt', '/maint'];

const under = (path, base) => path === base || path.startsWith(base === '/' ? '/@@never' : base + '/');

// true = this app may show this page. Not an app deployment (APP_ID empty or unknown) = always true.
export function appAllows(path) {
  if (!APPS[APP_ID]) return true;
  if (path.startsWith('/api/') || path.startsWith('/_next')) return true;
  if (ALWAYS.some((b) => under(path, b))) return true;
  return (PAGES[APP_ID] || []).some((b) => under(path, b));
}

// Cron jobs must run once, not once per app: only Office (or the full site with no APP_ID) runs them. CRON_OFF=1 switches them off in any deployment (used while the old full site still runs them).
export function skipCron(req) {
  if (process.env.CRON_OFF === '1') {} else if (!APP_ID || APP_ID === 'office') return null;
  const h = req.headers.get('authorization') || '';
  const cron = h.startsWith('Bearer ') || /vercel-cron/i.test(req.headers.get('user-agent') || '');
  return cron ? Response.json({ skipped: 'cron runs only in the Office app' }) : null;
}
