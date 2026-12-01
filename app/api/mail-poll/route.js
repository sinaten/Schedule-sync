import { currentUser } from '../../../lib/user';
import { db } from '../../../lib/db';
import { pollMail } from '../../../lib/mail';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Called by the bell of any signed-in person about once a minute. Whoever asks first in a minute makes the check; it only asks Gmail whether new mail arrived (no tokens) and reads only if it did.
export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ error: 'No access' }, { status: 403 });
  if (!process.env.MAIL_USER || !process.env.MAIL_APP_PASSWORD) return Response.json({ ok: true, skipped: 'no mailbox' });
  const sql = await db();
  const [r] = await sql`select value from settings where key = 'mailpoll_at'`;
  const last = r && r.value && r.value.at ? new Date(r.value.at).getTime() : 0;
  if (Date.now() - last < 50000) return Response.json({ ok: true, skipped: 'recent' });
  await sql`insert into settings(key, value) values('mailpoll_at', ${JSON.stringify({ at: new Date().toISOString() })}::jsonb) on conflict (key) do update set value = excluded.value`;
  return Response.json(await pollMail());
}
