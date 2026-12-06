// Questions about OLD issues / issue cards / searching. Only then does Sina read the last 400 issues from the database (about 8-10 seconds).
// Every other question skips that read. Shown in Admin > AI > Workflow > Scenarios.
export const OLD_PHRASES = {
  fa: ['این المان قبلاً ایشو داشته؟', 'ایشوی قبلی این قطعه چی بود؟', 'کارت قدیمی این رو نشون بده', 'قبلاً برای این مشکل ثبت کرده بودیم؟', 'ببینم این المان قبلاً کجا ایشو خورده', 'ایشوهای قدیمی رو بگرد', 'ایشو شماره … رو پیدا کن', 'کارت شماره … کجاست؟', 'سرچ ایشو', 'جستجو بین ایشوها', 'تاریخچه‌ی این قطعه'],
  en: ['Has this part had an issue before?', 'Show me the old issue for this element', 'Was this already registered before?', 'Search the old issues', 'Find issue number …', 'Where is card …?', 'Issue history of this element', 'Search the issues'],
  es: ['¿Esta pieza tuvo una incidencia antes?', 'Muéstrame la incidencia anterior', 'Busca en las incidencias antiguas', 'Busca la tarjeta número …'],
  zh: ['这个构件以前有问题吗？', '给我看以前的问题卡', '搜索以前的问题', '找编号…的卡片'],
};
export const WAIT_LINE = {
  fa: 'الان ایشوهای قبلی رو می‌گردم، حدود ده ثانیه صبر کن.',
  en: 'I am looking through the earlier issues now, please wait about ten seconds.',
  es: 'Estoy revisando las incidencias anteriores, espera unos diez segundos.',
  zh: '我正在查找以前的问题，请稍等大约十秒。',
};
const RE = /(قبلا|قبلاً|قبلی|قدیم|سابق|تاریخچه|سرچ|جستجو|جست‌وجو|بگرد|پیدا کن|کارت|ایشو\s*(شماره\s*)?[#\d۰-۹]|\b(before|earlier|previous|old|history|search|find|look ?up|card|issue\s*(number|no\.?|#)?\s*\d)\b|antes|anterior|antigu|busca|tarjeta|incidencia\s*\d|以前|之前|旧|历史|搜索|查找|卡片)/i;
export const wantsOld = (t) => RE.test(String(t || ''));
