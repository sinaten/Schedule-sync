import { currentUser, canJob } from '../../../lib/user';
import { db } from '../../../lib/db';
import { projectLoc } from '../../../lib/projloc';
export const dynamic = 'force-dynamic';
// Read only: the project's location, places and contacts from Admin > Projects (for the AI sphere windows Location and Call Sheet).
export async function GET(req) {
  const job = new URL(req.url).searchParams.get('job') || '';
  const u = await currentUser();
  if (!u || !job || !canJob(u, job)) return Response.json({ error: 'No access' }, { status: 403 });
  return Response.json(await projectLoc(await db(), job));
}
