import { db } from '../../../../lib/db';
import { currentUser } from '../../../../lib/user';
import { compile } from '../../../../lib/maintplay';
export const dynamic = 'force-dynamic';
// One maintenance item with its steps ready to show (used by the player window and by Sina).
export async function GET(req) {
  if (!(await currentUser())) return Response.json({ error: 'Login required' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[a-f0-9]{32}$/.test(id)) return Response.json({ error: 'No item' }, { status: 404 });
  const sql = await db();
  const [r] = await sql`select value from settings where key = ${'maint:' + id}`;
  if (!r) return Response.json({ error: 'No item' }, { status: 404 });
  return Response.json({ item: await compile(sql, { id, ...r.value }) });
}
