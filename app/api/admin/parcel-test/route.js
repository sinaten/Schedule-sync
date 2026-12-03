import { currentUser, isAdmin } from '../../../../lib/user';
import { aftershipTest } from '../../../../lib/aftership';
export const dynamic = 'force-dynamic';
// Admins only: checks that the AfterShip key works. Registers nothing and uses no tokens.
export async function GET() {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  return Response.json(await aftershipTest());
}
