import { currentUser, isAdmin } from '../../../../lib/user';
import { scanSite } from '../../../../lib/parcelscan';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
// Every 10 minutes (Vercel cron, Bearer CRON_SECRET) or by an admin (Box > Scan now): Postman reads the site texts for tracking numbers. No tokens.
export async function GET(req) {
  const sec = process.env.CRON_SECRET;
  if (!sec || req.headers.get('authorization') !== 'Bearer ' + sec) return Response.json({ error: 'No access' }, { status: 401 });
  return Response.json(await scanSite(3));
}
export async function POST(req) {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  return Response.json(await scanSite(Math.min(90, Number(b.days) || 30)));
}
