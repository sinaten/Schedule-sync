// Opener agent: a separate small helper that only opens sphere windows on a spoken or typed command. It never talks and never calls the AI.
// ready:false = the icon has no window yet, so the command does nothing. Now every icon of the sphere opens by voice (Location and Call Sheet open their "coming soon" window).
import { WINDOW_WORDS } from '../lib/words';
export const LIB = [
  { key: 'weather', name: 'Weather', ready: true, words: WINDOW_WORDS.weather },
  { key: 'icard', name: 'Issue card', ready: true, words: WINDOW_WORDS.icard },
  { key: 'email', name: 'Email', ready: true, words: WINDOW_WORDS.email },
  { key: 'aplan', name: 'Action plan', ready: true, words: WINDOW_WORDS.aplan },
  { key: 'ptrack', name: 'Parcel tracking', ready: true, words: WINDOW_WORDS.ptrack },
  { key: 'model', name: '3D model', ready: true, words: WINDOW_WORDS.model },
  { key: 'project', name: 'Project', ready: true, words: WINDOW_WORDS.project },
  { key: 'home', name: 'Jobs', ready: true, words: WINDOW_WORDS.home },
  { key: 'issue', name: 'New issue', ready: true, words: WINDOW_WORDS.issue },
  { key: 'isearch', name: 'Issue search', ready: true, words: WINDOW_WORDS.isearch },
  { key: 'issues', name: 'Inspection', ready: true, words: WINDOW_WORDS.issues },
  { key: 'follow', name: 'Follow-up', ready: true, words: WINDOW_WORDS.follow },
  { key: 'scan', name: 'Scan QR', ready: true, words: WINDOW_WORDS.scan },
  { key: 'admin', name: 'Admin', ready: true, words: WINDOW_WORDS.admin },
  { key: 'loc', name: 'Location', ready: true, words: WINDOW_WORDS.loc },
  { key: 'call', name: 'Call Sheet', ready: true, words: WINDOW_WORDS.call },
  { key: 'handy', name: 'Handyman', ready: true, words: WINDOW_WORDS.handy },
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
const KEEP = ['issue', 'model', 'isearch'];   // the windows the issue scenario needs
export function runOpener(key) {
  const it = LIB.find((i) => i.key === key);
  if (!it || !it.ready || typeof window === 'undefined') return null;
  try { window.dispatchEvent(new CustomEvent('ss-sphere-open', { detail: { key, direct: true } })); } catch (e) { /* ignore */ }
  return it;
}
