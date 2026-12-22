import { pollMail } from '../../../../lib/mail';
import { skipCron } from '../../../../lib/appid';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
// Every minute (Vercel Pro cron, same CRON_SECRET as the orders job): checks only whether new mail arrived; reads and summarizes only when it did. Read only.
export async function GET(req) {
  const skipped = skipCron(req); if (skipped) return skipped;
  const sec = process.env.CRON_SECRET;
  if (!sec || req.headers.get('authorization') !== 'Bearer ' + sec) return Response.json({ error: 'No access' }, { status: 401 });
  return Response.json(await pollMail());
}
