import { serveBlob } from '../../../../lib/blobserve';
import { currentUser } from '../../../../lib/user';
export const dynamic = 'force-dynamic';

// A Maintenance photo or video, for any signed-in person (Sina shows them while walking someone through a repair).
export async function GET(req) {
  if (!(await currentUser())) return new Response('Login required', { status: 401 });
  const p = new URL(req.url).searchParams.get('p') || '';
  if (!p.startsWith('maint/') || p.includes('..')) return new Response('Not found', { status: 404 });
  return serveBlob(req, p);
}
