// Opener agent: a separate small helper that only opens sphere windows on a spoken or typed command. It never talks and never calls the AI.
// ready:false = the icon is not defined yet, so the command does nothing until we define it.
export const LIB = [
  { key: 'weather', name: 'Weather', ready: true, words: ['آب و هوا', 'آب وهوا', 'هوا', 'دما', 'weather', 'forecast', 'clima', 'tiempo', '天气'] },
  { key: 'icard', name: 'Issue card', ready: false, words: ['ایشو کارت', 'کارت ایشو', 'مشکلات امروز', 'issue card', 'issues today', 'problems today'] },
  { key: 'email', name: 'Email', ready: true, words: ['ایمیل', 'ایمیل‌ها', 'email', 'emails', 'mail', 'correo'] },
  { key: 'aplan', name: 'Action plan', ready: false, words: ['اکشن پلن', 'برنامه عمل', 'برنامه امروز', 'action plan', 'plans today', 'plan de acción'] },
  { key: 'ptrack', name: 'Parcel tracking', ready: true, words: ['پارسل', 'بسته', 'مرسوله', 'parcel', 'parcels', 'delivery', 'tracking', 'paquete'] },
  { key: 'model', name: '3D model', ready: true, words: ['مدل', 'مدل سه بعدی', 'ریویت', 'model', '3d', 'revit', 'modelo'] },
  { key: 'project', name: 'Project', ready: true, words: ['پروژه', 'پوشه', 'project', 'folder', 'proyecto'] },
  { key: 'home', name: 'Jobs', ready: true, words: ['جابز', 'همه پروژه', 'لیست پروژه', 'jobs', 'all jobs'] },
  { key: 'issue', name: 'New issue', ready: true, words: ['ایشو جدید', 'ایشو بساز', 'new issue', 'report a problem'] },
  { key: 'isearch', name: 'Issue search', ready: true, words: ['سرچ ایشو', 'جستجوی ایشو', 'جست و جوی ایشو', 'issue search', 'search issues', 'search issue'] },
  { key: 'issues', name: 'Inspection', ready: true, words: ['بازرسی', 'اینسپکشن', 'لیست ایشو', 'inspection', 'inspect', 'issues list'] },
  { key: 'follow', name: 'Follow-up', ready: true, words: ['فالو آپ', 'فالوآپ', 'پیگیری', 'follow up', 'follow-up', 'followup'] },
  { key: 'scan', name: 'Scan QR', ready: true, words: ['اسکن', 'کیوآر', 'دوربین', 'scan', 'qr', 'camera'] },
  { key: 'admin', name: 'Admin', ready: true, words: ['ادمین', 'تنظیمات', 'admin', 'settings'] },
  { key: 'loc', name: 'Location', ready: false, words: ['لوکیشن', 'موقعیت', 'location'] },
  { key: 'call', name: 'Call Sheet', ready: false, words: ['کال شیت', 'تماس', 'شماره', 'call sheet', 'contacts', 'phone'] },
];
const VERBS = ['باز', 'بیار', 'نشون', 'نشان', 'برو', 'open', 'show', 'go to', 'abre', 'muestra', '打开'];
const norm = (s) => String(s || '').toLowerCase().replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').replace(/[‌‏]/g, ' ').replace(/[.,!?؟،]/g, ' ').replace(/\s+/g, ' ').trim();

// returns { key, ready } when the text is an open command for a known icon, otherwise null
export function matchOpen(text) {
  const t = norm(text);
  if (!t || t.length > 60 || !VERBS.some((v) => t.includes(v))) return null;
  let best = null, bl = 0;
  for (const it of LIB) for (const w of it.words) { const n = norm(w); if (n.length > bl && t.includes(n)) { best = it; bl = n.length; } }
  return best ? { key: best.key, ready: best.ready, name: best.name } : null;
}

// the Opener agent's only job: open the window the manager (Sina) ordered. Nothing else.
import { pkWant } from './sphereKeeper';
const KEEP = ['issue', 'model', 'isearch'];   // the windows the issue scenario needs; PageKeeper ignores every other opening (email, weather...) and only works inside the scenario
export function runOpener(key) {
  const it = LIB.find((i) => i.key === key);
  if (!it || !it.ready || typeof window === 'undefined') return null;
  try { window.dispatchEvent(new CustomEvent('ss-sphere-open', { detail: { key, direct: true } })); if (KEEP.includes(key)) pkWant(key); } catch (e) { /* ignore */ }
  return it;
}
