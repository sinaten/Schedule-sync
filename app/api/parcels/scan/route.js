import { currentUser, isAdmin } from '../../../../lib/user';
import { scanSite } from '../../../../lib/parcelscan';
import { trackParcels } from '../../../../lib/parceltrack';
import { db } from '../../../../lib/db';
// writes when the scan last ran (shown in Admin > Box), so a cron that does not run can be seen
async function note(by, s, t) { try { const v = JSON.stringify({ at: new Date().toISOString(), by, numbers: s && s.numbers, mails: s && s.mails, errors: s && s.errors, added: s && s.added, looked: t && t.looked, found: t && t.found, skipped: t && t.skipped }); await (await db())`insert into settings(key, value) values('parcels:lastscan', ${v}::jsonb) on conflict (key) do update set value = excluded.value`; } catch (e) { /* optional */ } }
import { skipCron } from '../../../../lib/appid';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
// Every 10 minutes (Vercel cron, Bearer CRON_SECRET) or by an admin (Box > Scan now): Postman reads the site texts for tracking numbers. No tokens.
export async function GET(req) {
  const skipped = skipCron(req); if (skipped) return skipped;
  const sec = process.env.CRON_SECRET;
  const okc = sec ? req.headers.get('authorization') === 'Bearer ' + sec : /vercel-cron/i.test(req.headers.get('user-agent') || '');
  if (!okc) return Response.json({ error: 'No access' }, { status: 401 });
  const s = await scanSite(3);
  const t = await trackParcels(8).catch(() => null);
  await note('cron', s, t);
  return Response.json({ ...s, track: t });
}
export async function POST(req) {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const s = await scanSite(Math.min(90, Number(b.days) || 30));
  const t = await trackParcels(10).catch(() => null);
  await note('button', s, t);
  return Response.json({ ...s, track: t });
}
