// Planner agent: no AI, it only runs rules. Each rule looks at data and, when its condition is true, tells the sphere to put a card into the orbit with a lit bell.
// It never opens a window and never covers what the person is doing. A new rule = one new row in RULES.
// Rule 1: a parcel of this person's work changed status -> the Parcel tracking card joins the orbit with a bell.
import { addNews } from './sphereNews';
const seenKey = (job) => 'ss-parcel-seen:' + job;
const RULES = [
  {
    id: 'parcel-changed', card: 'ptrack',
    check: async (job) => {
      const j = await fetch('/api/orders?chips=1&job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (!j || !j.map) return 0;
      const me = j.me || '', now = {};
      for (const e of Object.keys(j.map)) for (const p of j.map[e]) { if (me && p.author === me) now[p.id] = String(p.status || '') + '|' + String(p.last_scan || ''); }
      let was = null;
      try { was = JSON.parse(localStorage.getItem(seenKey(job)) || 'null'); } catch (e) { was = null; }
      try { localStorage.setItem(seenKey(job), JSON.stringify(now)); } catch (e) { /* ignore */ }
      if (!was) return 0;   // first look: nothing counts as changed
      const ch = Object.keys(now).filter((id) => was[id] !== undefined && was[id] !== now[id]);
      for (const e of Object.keys(j.map)) for (const p of j.map[e]) { if (ch.includes(String(p.id)) || ch.includes(p.id)) addNews(job, { id: 'p' + p.id + ':' + now[p.id], key: 'ptrack', text: 'Parcel "' + (p.title || p.label || p.id) + '" changed status to ' + (p.status || 'updated') + ' (element ' + e + ')', detail: [p.carrier, p.tracking, p.eta ? 'ETA ' + p.eta : '', p.last_scan].filter(Boolean).join(', ') }); }
      return ch.length;
    },
  },
  {   // Rule 2: any new email for a card of this project -> the Email card joins the orbit; its bell number comes from the mail alerts
    id: 'mail-new', card: 'email', count: false,
    check: async (job) => {
      await fetch('/api/mail-poll', { cache: 'no-store' }).catch(() => null);
      const j = await fetch('/api/mail-alerts', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      const mine = j && Array.isArray(j.items) ? j.items.filter((it) => it.job === job) : [];
      for (const it of mine) addNews(job, { id: 'm' + it.id, key: 'email', text: 'Email from ' + (it.from || 'someone') + ' about card ' + (it.label || it.element || ''), detail: it.summary || '' });
      return mine.length;
    },
  },
];
export function startPlanner(job, emit) {
  let dead = false;
  const run = async () => { if (dead || document.hidden) return; for (const r of RULES) { try { const n = await r.check(job); if (!dead && n > 0) emit(r.card, n, r.count !== false); } catch (e) { /* ignore */ } } };
  run(); const t = setInterval(run, 60000);
  return () => { dead = true; clearInterval(t); };
}
