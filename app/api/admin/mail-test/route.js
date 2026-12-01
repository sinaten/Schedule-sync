import { currentUser, isAdmin } from '../../../../lib/user';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
// Admins only. Read only: opens the site mailbox (Gmail, IMAP), counts the inbox and lists the newest 5 headers. Never sends, moves or deletes.
export async function GET() {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const user = process.env.MAIL_USER, pass = process.env.MAIL_APP_PASSWORD;
  if (!user || !pass) return Response.json({ ok: false, error: 'MAIL_USER or MAIL_APP_PASSWORD is not set in Vercel' });
  const { ImapFlow } = await import('imapflow');
  const c = new ImapFlow({ host: 'imap.gmail.com', port: 993, secure: true, auth: { user, pass }, logger: false, socketTimeout: 20000 });
  try {
    await c.connect();
    const lock = await c.getMailboxLock('INBOX', { readOnly: true });
    try {
      const total = c.mailbox.exists || 0;
      const items = [];
      if (total) {
        for await (const m of c.fetch(`${Math.max(1, total - 4)}:*`, { envelope: true })) {
          items.push({ from: (m.envelope.from?.[0]?.address) || '', subject: m.envelope.subject || '', date: m.envelope.date });
        }
      }
      return Response.json({ ok: true, user, total, latest: items.reverse() });
    } finally { lock.release(); }
  } catch (e) {
    return Response.json({ ok: false, error: String(e.responseText || e.message || e).slice(0, 200) });
  } finally { try { await c.logout(); } catch {} }
}
