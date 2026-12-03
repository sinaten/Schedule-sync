import { currentUser, isAdmin } from '../../../../lib/user';
export const dynamic = 'force-dynamic';
// Admins only: which services have their key set on the server (yes or no only; a key is never sent out and never typed in the site).
export async function GET() {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const e = process.env;
  return Response.json({
    claude: !!e.ANTHROPIC_API_KEY,
    openai: !!e.OPENAI_API_KEY,
    autodesk: !!(e.APS_CLIENT_ID && e.APS_CLIENT_SECRET),
    cron: !!e.CRON_SECRET,
    mail: !!(e.MAIL_USER && e.MAIL_APP_PASSWORD),
    parcel: !!e.AFTERSHIP_API_KEY,
    database: !!e.DATABASE_URL,
  });
}
