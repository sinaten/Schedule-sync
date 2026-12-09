// WORDS: every word and phrase Sina understands, in ONE file (Persian, English, Spanish, Chinese). Nothing else keeps its own word list.
// The icon list (sphereOpener.js), the old-issue question detector, the voice and text agents and Admin > AI > Workflow > Scenarios > Words all read from here.
export const WINDOW_WORDS = {
  weather: ['آب و هوا', 'آب وهوا', 'هوا', 'دما', 'هواشناسی', 'وضعیت هوا', 'weather', 'forecast', 'temperature', 'clima', 'tiempo', 'pronóstico', '天气', '天气预报', '气温'],
  icard: ['ایشو کارت', 'کارت ایشو', 'کارت‌های ایشو', 'مشکلات امروز', 'ایشوهای امروز', 'issue card', 'issue cards', 'issues today', 'problems today', 'tarjeta de incidencia', 'incidencias de hoy', '问题卡', '今天的问题'],
  email: ['ایمیل', 'ایمیل‌ها', 'ایمیلام', 'میل', 'نامه', 'email', 'emails', 'e-mail', 'mail', 'inbox', 'correo', 'correos', '邮件', '电子邮件', '收件箱'],
  aplan: ['اکشن پلن', 'برنامه عمل', 'برنامه اقدام', 'برنامه امروز', 'action plan', 'action plans', 'plans today', 'plan de acción', 'planes de hoy', '行动计划', '今天的计划'],
  ptrack: ['پارسل', 'بسته', 'مرسوله', 'رهگیری', 'پیگیری بسته', 'parcel', 'parcels', 'package', 'delivery', 'tracking', 'paquete', 'paquetes', 'envío', '包裹', '快递', '物流'],
  model: ['مدل', 'مدل سه بعدی', 'مدل سه‌بعدی', 'ریویت', 'model', '3d model', '3d', 'revit', 'modelo', 'modelo 3d', '模型', '三维模型', '3D模型'],
  project: ['پروژه', 'پروژه‌ها', 'پوشه', 'project', 'projects', 'folder', 'proyecto', 'proyectos', '项目', '文件夹'],
  home: ['جابز', 'همه پروژه', 'لیست پروژه', 'خانه', 'jobs', 'all jobs', 'home', 'trabajos', 'todos los proyectos', '工作列表', '所有项目', '主页'],
  issue: ['ایشو جدید', 'ایشو بساز', 'new issue', 'report a problem'],
  isearch: ['سرچ ایشو', 'جستجوی ایشو', 'جست و جوی ایشو', 'issue search', 'search issues', 'search issue', 'buscar incidencias', '搜索问题', '问题搜索'],
  issues: ['بازرسی', 'اینسپکشن', 'لیست ایشو', 'inspection', 'inspect', 'issues list', 'inspección', 'lista de incidencias', '检查', '巡检', '问题列表'],
  follow: ['فالو آپ', 'فالوآپ', 'پیگیری', 'follow up', 'follow-up', 'followup', 'seguimiento', '跟进', '跟踪'],
  scan: ['اسکن', 'کیوآر', 'دوربین', 'اسکنر', 'scan', 'scanner', 'qr', 'camera', 'escanear', 'escáner', 'cámara', '扫描', '二维码', '相机'],
  admin: ['ادمین', 'تنظیمات', 'مدیریت', 'admin', 'settings', 'administrator', 'ajustes', 'administrador', '管理', '设置', '管理员'],
  loc: ['لوکیشن', 'موقعیت', 'مکان', 'آدرس', 'location', 'locations', 'address', 'map', 'ubicación', 'ubicacion', 'dirección', '位置', '地点', '地址'],
  handy: ['هندیمن', 'هندی من', 'هندی‌من', 'handyman', 'handy man', 'mr fix it', 'manitas', '万能修理工', '修理工'],
  call: ['کال شیت', 'کالشیت', 'تماس', 'شماره', 'شماره تلفن', 'مخاطبین', 'call sheet', 'callsheet', 'contacts', 'phone', 'phones', 'hoja de llamadas', 'contactos', 'teléfonos', '联系表', '联系人', '电话'],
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

// Scenario sentences and the person's answers, in every language (the scenario and the Words view read these)
export const ICON_EXPLAIN = {
  fa: 'مداد برای ثبت یک ایشوی جدید درباره‌ی این قطعه است. ذره‌بین نشان می‌دهد قبلاً درباره‌ی این قطعه چه چیزی گزارش شده.',
  en: 'The pencil is for registering a NEW issue about this part. The magnifier shows what was reported about this part BEFORE.',
  es: 'El lápiz sirve para registrar una incidencia NUEVA de esta pieza. La lupa muestra lo que se reportó ANTES sobre esta pieza.',
  zh: '铅笔用于为这个构件登记一个新问题。放大镜显示以前关于这个构件报告过什么。',
};
export const ICON_ASK = {
  fa: 'کدام را می‌خواهی، ایشوی جدید یا ایشوهای قبلی؟',
  en: 'Which one do you want, a new issue or the earlier ones?',
  es: '¿Cuál quieres, una incidencia nueva o las anteriores?',
  zh: '你想要哪一个，新问题还是以前的问题？',
};
export const AGREE_ASK = {
  fa: 'اگر این متن مورد تأیید توست که ثبتش کنم، بگو: مورد تأیید است. اگر نه، بگو چه اصلاحی انجام بدهم یا دوباره سؤال بپرسم.',
  en: 'If this text is approved by you, so I register it, say: approved. If not, tell me what to change, or I can ask you questions again.',
  es: 'Si este texto está aprobado por ti para que lo registre, di: aprobado. Si no, dime qué cambiar o te hago las preguntas otra vez.',
  zh: '如果你认可这段文字，我就登记它，请说：已批准。如果不认可，请告诉我要修改什么，或者我再问你几个问题。',
};
export const AGREE_WORDS = {
  fa: ['مورد تأیید است', 'مورد تاییده', 'تأیید می‌کنم', 'تایید', 'بله موافقم', 'موافقم', 'آره', 'بله', 'اوکی', 'درسته', 'بنویس'],
  en: ['approved', 'I approve', 'it is approved', 'yes, I agree', 'I agree', 'yes', 'yeah', 'ok', 'okay', 'go ahead', 'write it'],
  es: ['aprobado', 'lo apruebo', 'sí, estoy de acuerdo', 'estoy de acuerdo', 'sí', 'vale', 'de acuerdo', 'adelante', 'escríbelo'],
  zh: ['已批准', '我批准', '批准', '是的，我同意', '我同意', '同意', '是的', '好的', '可以', '写吧'],
};
