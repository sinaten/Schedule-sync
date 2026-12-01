import { syncMail } from '../../../../lib/mail';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;
// Once a day (Vercel cron, same CRON_SECRET as the orders job): the mail reader reads the site mailbox. Read only.
export async function GET(req) {
  const sec = process.env.CRON_SECRET;
  if (!sec || req.headers.get('authorization') !== 'Bearer ' + sec) return Response.json({ error: 'No access' }, { status: 401 });
  return Response.json(await syncMail(3));
}
