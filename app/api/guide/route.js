import { db } from '../../../lib/db';
import { currentUser, canJob, isAdmin } from '../../../lib/user';
import { guideReply } from '../../../lib/guideagent';
import { issuesDb } from '../../../lib/issues';
import { issueLabeler } from '../../../lib/ids';
import { wantsOld } from '../../../lib/oldissue';
export const dynamic = 'force-dynamic';

// The guide is switched off until an admin turns it on (so no tokens are used by accident). Each person: at most 30 questions an hour.
async function isOn(sql) { const [r] = await sql`select value from settings where key = 'guideagent'`; return !!(r && r.value && r.value.on === true); }
const hits = new Map();
const CACHE = new Map();
export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: 'Sign in' }, { status: 401 });
  const sql = await db();
  return Response.json({ on: await isOn(sql), admin: isAdmin(u), name: u.name || '', voice: !!process.env.OPENAI_API_KEY });
}
export async function POST(req) {
  const u = await currentUser();
  if (!u) return Response.json({ error: 'Sign in' }, { status: 401 });
  const sql = await db();
  const b = await req.json().catch(() => ({}));
  if (typeof b.toggle === 'boolean') {
    if (!isAdmin(u)) return Response.json({ error: 'Admins only' }, { status: 403 });
    await sql`insert into settings(key, value) values('guideagent', ${JSON.stringify({ on: b.toggle })}::jsonb) on conflict (key) do update set value = excluded.value`;
    return Response.json({ ok: true, on: b.toggle });
  }
  if (!(await isOn(sql))) return Response.json({ error: 'off' }, { status: 409 });
  const now = Date.now();
  const h = (hits.get(u.name) || []).filter((t) => now - t < 3600000);
  if (h.length >= 30) return Response.json({ error: 'Too many questions this hour. Try again later.' }, { status: 429 });
  h.push(now); hits.set(u.name, h);
  // projects list: parallel queries, kept 60 s in memory per person (a warm server answers the next question without asking the database again)
  const ck = 'p:' + u.name; const hit = CACHE.get(ck);
  let names, projects;
  if (hit && Date.now() - hit.t < 60000) { names = hit.names; projects = hit.projects; }
  else {
    const [rows, meta, sites] = await Promise.all([
      sql`select distinct job from schedules where coalesce(job, '') <> '' order by 1`,
      sql`select substr(key, 10) as job, value from settings where key like 'projmeta:%'`,
      sql`select substr(key, 6) as id, value from settings where key like 'site:%'`,
    ]);
    names = rows.map((r) => r.job).filter((j) => canJob(u, j));
    const siteOf = new Map(meta.map((m) => [m.job, (m.value && m.value.siteId) || '']));
    const siteBy = new Map(sites.map((x) => [x.id, x.value || {}]));
    projects = names.map((n) => { const sv = siteBy.get(siteOf.get(n) || '') || {}; return { name: n, site: sv.name || '', city: [sv.city, sv.country].filter(Boolean).join(', ') }; });
    CACHE.set(ck, { t: Date.now(), names, projects });
  }
  // the last 400 issues are read only when the question is about old issues / cards / searching (about 8-10 s); otherwise skipped
  const lastQ = [...(Array.isArray(b.messages) ? b.messages : [])].reverse().find((m) => m && m.role === 'user');
  const wantOld = b.old === true || wantsOld(lastQ && lastQ.content);
  let cards = wantOld ? [] : null;
  const cck = 'c:' + u.name; const chit = CACHE.get(cck);
  if (wantOld && chit && Date.now() - chit.t < 60000) cards = chit.cards;
  else if (wantOld) try {
    const isql = await issuesDb();
    const lab = await issueLabeler(isql);
    const ir = await isql`select job, no, description from issues order by updated_at desc limit 400`;
    cards = ir.filter((c) => names.includes(c.job)).slice(0, 250).map((c) => ({ job: c.job, card: lab(c.job)(c.no), title: String(c.description || '').split('\n')[0].slice(0, 60) }));
    CACHE.set(cck, { t: Date.now(), cards });
  } catch (e) { cards = []; }
  const r = await guideReply(u, projects, cards, Array.isArray(b.messages) ? b.messages : [], b.lang, !!b.onJob, { tab: String(b.tab || '').slice(0, 12), path: String(b.path || '').slice(0, 120), news: String(b.news || '').slice(0, 3000), state: String(b.state || '').slice(0, 400) });
  if (!r.ok) return Response.json({ error: r.reason === 'nokey' ? 'Sina has no key yet.' : 'Sina could not answer now.' }, { status: 502 });
  return Response.json({ reply: r.reply, open: r.open, choices: r.choices || [], issue: r.issue || null, tab: r.tab || null, sphere: r.sphere || null });
}
