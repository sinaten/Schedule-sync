import { currentUser, canEdit } from '../../../../lib/user';
import { db } from '../../../../lib/db';
import { scanSite } from '../../../../lib/parcelscan';
import { trackParcels } from '../../../../lib/parceltrack';
import { readLabels } from '../../../../lib/labelread';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
// Back-up for the Vercel cron: the bell calls this every minute while an editor or admin has the site open. Only ONE run per 9 minutes happens (the first caller wins the claim),
// so it costs nothing extra. It does the same work as the cron: Postman scan, Sorter (AfterShip), Label Reader (limited per day).
export async function POST() {
  const u = await currentUser();
  if (!u || !canEdit(u)) return Response.json({ ok: false });
  const sql = await db();
  const first = JSON.stringify({ at: new Date().toISOString(), by: 'visit' });
  let claimed = [];
  try { claimed = await sql`insert into settings(key, value) values('parcels:lastscan', ${first}::jsonb) on conflict (key) do update set value = excluded.value where (settings.value->>'at')::timestamptz < now() - interval '9 minutes' returning key`; } catch (e) { return Response.json({ ok: false }); }
  if (!claimed.length) return Response.json({ ok: true, skipped: true });
  const s = await scanSite(3).catch(() => null);
  const t = await trackParcels(8).catch(() => null);
  await readLabels(3).catch(() => null);
  try { const v = JSON.stringify({ at: new Date().toISOString(), by: 'visit', numbers: s && s.numbers, mails: s && s.mails, errors: s && s.errors, added: s && s.added, looked: t && t.looked, found: t && t.found }); await sql`insert into settings(key, value) values('parcels:lastscan', ${v}::jsonb) on conflict (key) do update set value = excluded.value`; } catch (e) { /* optional */ }
  return Response.json({ ok: true, looked: t && t.looked });
}
