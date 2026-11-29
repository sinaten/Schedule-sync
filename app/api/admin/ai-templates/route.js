import { currentUser, isAdmin } from '../../../../lib/user';
import { db } from '../../../../lib/db';
export const dynamic = 'force-dynamic';
const no = () => Response.json({ error: 'Admins only' }, { status: 403 });
const KEY = 'aitemplates';
const GROUPS = ['issues', 'activities', 'orientation'];
const OTHER = { id: 'other', name: 'Other', body: '', ap: '', priority: 'noncritical', checklists: [], fixed: true };
const s = (v, n) => String(v == null ? '' : v).slice(0, n);
// Cleans whatever comes in: three groups, at most 40 templates each, checklists with at most 40 items. Issues always keep "Other".
function clean(x) {
  const out = {};
  GROUPS.forEach((g) => {
    const a = Array.isArray(x && x[g]) ? x[g] : [];
    out[g] = a.filter((t) => t && t.id !== 'other').slice(0, 40).map((t) => ({
      id: s(t.id, 40) || 't' + Math.random().toString(36).slice(2, 8),
      name: s(t.name, 80) || 'Untitled',
      body: s(t.body, 1500),
      ap: s(t.ap, 1500),
      priority: t.priority === 'critical' ? 'critical' : 'noncritical',
      checklists: (Array.isArray(t.checklists) ? t.checklists : []).slice(0, 10).map((c) => ({ name: s(c && c.name, 80) || 'Checklist', items: (Array.isArray(c && c.items) ? c.items : []).slice(0, 40).map((i) => s(i, 160)).filter(Boolean) })),
    }));
  });
  out.issues.push({ ...OTHER });
  return out;
}
export async function GET() {
  if (!isAdmin(await currentUser())) return no();
  const sql = await db();
  const [r] = await sql`select value from settings where key = ${KEY}`;
  return Response.json(clean(r && r.value));
}
export async function PUT(req) {
  if (!isAdmin(await currentUser())) return no();
  const b = await req.json().catch(() => ({}));
  const v = clean(b);
  const sql = await db();
  await sql`insert into settings(key, value) values(${KEY}, ${JSON.stringify(v)}::jsonb) on conflict (key) do update set value = excluded.value`;
  return Response.json(v);
}
