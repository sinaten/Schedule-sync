import { currentUser, isAdmin } from '../../../lib/user';
import { db } from '../../../lib/db';
import { cleanRules, ruleFor } from '../../../lib/stepicons';
export const dynamic = 'force-dynamic';
const KEY = 'stepicons';
async function load(sql) {
  const [r] = await sql`select value from settings where key = ${KEY}`;
  return cleanRules(r && r.value && r.value.rules);
}
// GET: the rules (anyone signed in). For an admin also the steps seen in orders that no rule matches. PUT { rules }: admin saves.
export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: 'No access' }, { status: 403 });
  const sql = await db();
  const rules = await load(sql);
  let missing = [];
  if (isAdmin(u)) {
    try {
      const rows = await sql`select steps from orders where steps is not null order by id desc limit 200`;
      const seen = new Set();
      for (const r of rows) for (const st of Array.isArray(r.steps) ? r.steps : []) { if (st && st.m && !ruleFor(rules, st.m)) seen.add(String(st.m).slice(0, 90)); }
      missing = [...seen].slice(0, 30);
    } catch (e) { /* no steps column yet */ }
  }
  return Response.json({ rules, missing });
}
export async function PUT(req) {
  const u = await currentUser();
  if (!isAdmin(u)) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const rules = cleanRules(b && b.rules);
  const sql = await db();
  await sql`insert into settings(key, value) values(${KEY}, ${JSON.stringify({ rules })}::jsonb) on conflict (key) do update set value = excluded.value`;
  return Response.json({ ok: true, rules });
}
