import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { webhookKey } from '@/lib/auth';
import { TAG_BY_BOARD } from '@/lib/fields';

export const dynamic = 'force-dynamic';

/**
 * Monday calls this whenever something changes on a CRM board. The app then drops its shared copy
 * of that board, so the next page view reads the change. No data is written here.
 */
export async function POST(req: Request) {
  const key = new URL(req.url).searchParams.get('key');
  if (key !== webhookKey()) return NextResponse.json({ error: 'not allowed' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (body?.challenge) return NextResponse.json({ challenge: body.challenge });
  const ev = body?.event || {};
  const tags = new Set<string>();
  for (const id of [ev.boardId, ev.parentItemBoardId]) {
    const t = TAG_BY_BOARD[Number(id)];
    if (t) tags.add(t);
  }
  if (!tags.size) ['projects', 'core', 'extra', 'work'].forEach((t) => tags.add(t));
  // a deliverable or client change also moves numbers on projects and the dashboard
  if (tags.has('core')) tags.add('projects');
  for (const t of tags) revalidateTag(t);
  return NextResponse.json({ ok: true, refreshed: [...tags] });
}
