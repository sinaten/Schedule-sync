import { currentUser, isAdmin } from '../../../../lib/user';
import { db } from '../../../../lib/db';
import { AGENTS_KEY, cleanAgents } from '../../../../lib/aiagents';
export const dynamic = 'force-dynamic';
const no = () => Response.json({ error: 'Admins only' }, { status: 403 });
// Admins only. GET = the agent types with their control prompts (the starting set until something is saved). PUT = save them.
export async function GET() {
  if (!isAdmin(await currentUser())) return no();
  const sql = await db();
  const [r] = await sql`select value from settings where key = ${AGENTS_KEY}`;
  return Response.json({ agents: cleanAgents(r && r.value) });
}
export async function PUT(req) {
  if (!isAdmin(await currentUser())) return no();
  const b = await req.json().catch(() => ({}));
  const a = cleanAgents(b && b.agents);
  const sql = await db();
  await sql`insert into settings(key, value) values(${AGENTS_KEY}, ${JSON.stringify(a)}::jsonb) on conflict (key) do update set value = excluded.value`;
  return Response.json({ ok: true, agents: a });
}
