import { currentUser, isAdmin } from '../../../../lib/user';
import { syncMail } from '../../../../lib/mail';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Admins only: read the mailbox now (read only).
export async function POST() {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  return Response.json(await syncMail(4));
}
