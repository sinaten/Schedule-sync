import { currentUser, isAdmin } from '../../../lib/user';
import { db } from '../../../lib/db';
import { loadLR, saveLR, readLabels, labelStats } from '../../../lib/labelread';
import { skipCron } from '../../../lib/appid';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
// GET: settings + today's numbers (admin). PUT {on, old, days, cap}: admin saves. POST: admin reads a few photos now. GET with the cron secret runs a batch.
export async function GET(req) {
  const skipped = skipCron(req); if (skipped) return skipped;
  const sec = process.env.CRON_SECRET;
  if (sec && req.headers.get('authorization') === 'Bearer ' + sec) return Response.json(await readLabels(6).catch((e) => ({ ok: false, error: String(e && e.message || e) })));
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const sql = await db();
  return Response.json({ cfg: await loadLR(sql), stats: await labelStats().catch(() => ({ read: 0, none: 0, labels: 0 })), key: !!process.env.ANTHROPIC_API_KEY });
}
export async function PUT(req) {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  return Response.json({ ok: true, cfg: await saveLR(await db(), b) });
}
export async function POST() {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  return Response.json(await readLabels(10).catch((e) => ({ ok: false, error: String(e && e.message || e) })));
}
