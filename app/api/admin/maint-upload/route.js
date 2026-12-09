import { handleUpload } from '@vercel/blob/client';
import { currentUser, isAdmin } from '../../../../lib/user';
export const dynamic = 'force-dynamic';

// Admins only: browser -> Vercel Blob uploads of Maintenance photos and videos (path must be inside maint/).
export async function POST(request) {
  const body = await request.json();
  try {
    const out = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!isAdmin(await currentUser())) throw new Error('Admins only');
        if (!pathname.startsWith('maint/') || pathname.includes('..')) throw new Error('Bad path');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'video/mp4', 'video/webm', 'video/quicktime'],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(out);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}
