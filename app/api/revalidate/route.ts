import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';

/**
 * POST /api/revalidate  (header: x-revalidate-secret)
 *
 * Called by `supabase_sync.py push` after new games are loaded, so the site
 * shows them right away instead of within the normal 24-hour refresh.
 * Drops the cached dataset + team list and every pre-built page; the next
 * visitor to each page triggers a fresh build from the database.
 */
export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;
  const given = request.headers.get('x-revalidate-secret') ?? '';
  if (!expected || !safeEqual(given, expected)) {
    return Response.json({ ok: false }, { status: 401 });
  }

  revalidateTag('toss-dataset', { expire: 0 });
  revalidateTag('teams', { expire: 0 });
  revalidatePath('/', 'layout');
  return Response.json({ ok: true, revalidatedAt: new Date().toISOString() });
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a), bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
