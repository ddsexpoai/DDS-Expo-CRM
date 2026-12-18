import { NextResponse } from 'next/server';
import { getFreshSnapshot } from '@/lib/data';
import { buildDigest, sendEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Sends the daily reminder email to ADMIN_EMAIL. Vercel Cron calls it each morning (see vercel.json)
 * with "Authorization: Bearer <CRON_SECRET>". Any other scheduler can call it with ?key=<CRON_SECRET>.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');
  const key = new URL(req.url).searchParams.get('key');
  if (!secret || (auth !== `Bearer ${secret}` && key !== secret)) return NextResponse.json({ error: 'not allowed' }, { status: 401 });
  try {
    const d = buildDigest(await getFreshSnapshot());
    await sendEmail(d.subject, d.html);
    return NextResponse.json({ ok: true, subject: d.subject, counts: d.counts });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'failed' }, { status: 500 });
  }
}
