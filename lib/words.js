// WORDS: every word and phrase Sina understands, in ONE file (Persian, English, Spanish, Chinese). Nothing else keeps its own word list.
// The icon list (sphereOpener.js), the old-issue question detector, the voice and text agents and Admin > AI > Workflow > Scenarios > Words all read from here.
export const WINDOW_WORDS = {
  weather: ['آب و هوا', 'آب وهوا', 'هوا', 'دما', 'weather', 'forecast', 'clima', 'tiempo', '天气'],
  icard: ['ایشو کارت', 'کارت ایشو', 'مشکلات امروز', 'issue card', 'issues today', 'problems today'],
  email: ['ایمیل', 'ایمیل‌ها', 'email', 'emails', 'mail', 'correo'],
  aplan: ['اکشن پلن', 'برنامه عمل', 'برنامه امروز', 'action plan', 'plans today', 'plan de acción'],
  ptrack: ['پارسل', 'بسته', 'مرسوله', 'parcel', 'parcels', 'delivery', 'tracking', 'paquete'],
  model: ['مدل', 'مدل سه بعدی', 'ریویت', 'model', '3d', 'revit', 'modelo'],
  project: ['پروژه', 'پوشه', 'project', 'folder', 'proyecto'],
  home: ['جابز', 'همه پروژه', 'لیست پروژه', 'jobs', 'all jobs'],
  issue: ['ایشو جدید', 'ایشو بساز', 'new issue', 'report a problem'],
  isearch: ['سرچ ایشو', 'جستجوی ایشو', 'جست و جوی ایشو', 'issue search', 'search issues', 'search issue'],
  issues: ['بازرسی', 'اینسپکشن', 'لیست ایشو', 'inspection', 'inspect', 'issues list'],
  follow: ['فالو آپ', 'فالوآپ', 'پیگیری', 'follow up', 'follow-up', 'followup'],
  scan: ['اسکن', 'کیوآر', 'دوربین', 'scan', 'qr', 'camera'],
  admin: ['ادمین', 'تنظیمات', 'admin', 'settings'],
  loc: ['لوکیشن', 'موقعیت', 'location'],
  call: ['کال شیت', 'تماس', 'شماره', 'call sheet', 'contacts', 'phone'],
};
// pencil = a NEW issue for the touched element; magnifier = what was reported before about that element (Sina presses them herself)
export const PENCIL_WORDS = ['ایشو جدید', 'ثبت ایشو', 'یه مشکل دارم', 'مشکل تازه', 'مشکل جدید ثبت کن', 'new issue', 'register an issue', 'report a problem', 'nueva incidencia', '新问题'];
export const MAGNIFIER_WORDS = ['ایشوی قبلی', 'قبلاً اینجا چی بوده', 'سابقه‌ی این قطعه', 'تاریخچه', 'قبلاً ثبت شده', 'seen before', 'earlier issues', 'history of this part', 'incidencias anteriores', '以前的问题'];
// questions about OLD issues / issue cards / searching: only these make Sina read the last 400 issues from the database
export const OLD_PHRASES = {
  fa: ['این المان قبلاً ایشو داشته؟', 'ایشوی قبلی این قطعه چی بود؟', 'کارت قدیمی این رو نشون بده', 'قبلاً برای این مشکل ثبت کرده بودیم؟', 'ببینم این المان قبلاً کجا ایشو خورده', 'ایشوهای قدیمی رو بگرد', 'ایشو شماره … رو پیدا کن', 'کارت شماره … کجاست؟', 'سرچ ایشو', 'جستجو بین ایشوها', 'تاریخچه‌ی این قطعه'],
  en: ['Has this part had an issue before?', 'Show me the old issue for this element', 'Was this already registered before?', 'Search the old issues', 'Find issue number …', 'Where is card …?', 'Issue history of this element', 'Search the issues'],
  es: ['¿Esta pieza tuvo una incidencia antes?', 'Muéstrame la incidencia anterior', 'Busca en las incidencias antiguas', 'Busca la tarjeta número …'],
  zh: ['这个构件以前有问题吗？', '给我看以前的问题卡', '搜索以前的问题', '找编号…的卡片'],
};
export const WAIT_LINE = {
  fa: 'الان دارم ایشوهای قبلی رو می‌گردم.',
  en: 'I am looking through the earlier issues for you now.',
  es: 'Estoy revisando las incidencias anteriores por ti.',
  zh: '我正在帮你查找以前的问题。',
};
const RE = /(قبلا|قبلاً|قبلی|قدیم|سابق|تاریخچه|سرچ|جستجو|جست‌وجو|بگرد|پیدا کن|کارت|ایشو\s*(شماره\s*)?[#\d۰-۹]|\b(before|earlier|previous|old|history|search|find|look ?up|card|issue\s*(number|no\.?|#)?\s*\d)\b|antes|anterior|antigu|busca|tarjeta|incidencia\s*\d|以前|之前|旧|历史|搜索|查找|卡片)/i;
export const wantsOld = (t) => RE.test(String(t || ''));
