import { db } from '../../../../lib/db';
import { currentUser } from '../../../../lib/user';
import { allItems, matchScore, isAssigned } from '../../../../lib/maintplay';
export const dynamic = 'force-dynamic';
// Sina: which maintenance items fit what the person said, and whether each is open for this project (general, or ticked for it).
export async function GET(req) {
  if (!(await currentUser())) return Response.json({ error: 'Login required' }, { status: 401 });
  const q = new URL(req.url).searchParams, text = q.get('q') || '', job = q.get('job') || '';
  const items = await allItems(await db());
  if (q.get('list')) return Response.json({ items: items.filter((it) => isAssigned(it, job) && (it.steps || []).length).map((it) => ({ id: it.id, name: it.name, steps: it.steps.length })) });
  const list = items.map((it) => ({ it, s: matchScore(it, text) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 5)
    .map(({ it }) => ({ id: it.id, name: it.name, assigned: isAssigned(it, job), steps: (it.steps || []).length }));
  return Response.json({ matches: list, all: list.length ? undefined : items.map((it) => it.name).slice(0, 30) });
}
