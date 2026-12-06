// Sina's short memory of notifications: each update becomes one sentence and stays 24 hours, then it is erased. Sina reads it when asked what is new.
const KEY = (job) => 'ss-news:' + job;
const DAY = 24 * 3600 * 1000;
export function getNews(job) {
  try {
    const a = JSON.parse(localStorage.getItem(KEY(job)) || '[]');
    const f = a.filter((x) => Date.now() - x.at < DAY);
    if (f.length !== a.length) localStorage.setItem(KEY(job), JSON.stringify(f));
    return f;
  } catch (e) { return []; }
}
export function addNews(job, item) {
  try {
    const a = getNews(job);
    if (a.some((x) => x.id === item.id)) return false;
    a.push({ ...item, at: Date.now() });
    localStorage.setItem(KEY(job), JSON.stringify(a.slice(-50)));
    try { window.dispatchEvent(new Event('ss-news-added')); } catch (e) { /* ignore */ }
    return true;
  } catch (e) { return false; }
}
const hhmm = (t) => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const newsText = (job) => getNews(job).map((x, i) => (i + 1) + '. [' + hhmm(x.at) + '] ' + x.text + (x.detail ? ' | details: ' + x.detail : '')).join('\n');
export const hoursLeft = (x) => Math.max(0, Math.round((DAY - (Date.now() - x.at)) / 3600000));
