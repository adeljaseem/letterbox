import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { hashKey } from '@/lib/security';
import { clientIp } from '@/lib/auth';
import { publicLetter } from '@/lib/mailbag';

export const dynamic = 'force-dynamic';
const PAGE = 20;

/** The public mailbag: the newest anonymous letters, 20 at a time (?before=<ISO date> for older ones). */
export async function GET(req: Request) {
  const s = store();
  const key = hashKey('mailbag:' + (await clientIp()));
  if ((await s.countEvents('mailbag', key, new Date(Date.now() - 3600_000).toISOString())) >= 300)
    return NextResponse.json({ ok: false, error: 'Please try again in a little while.' }, { status: 429 });
  await s.recordEvent('mailbag', key);

  const before = new URL(req.url).searchParams.get('before');
  const beforeIso = before && !Number.isNaN(Date.parse(before)) ? new Date(before).toISOString() : undefined;
  const letters = await s.listPublicLetters(PAGE + 1, beforeIso);
  const page = letters.slice(0, PAGE);
  const counts = await s.countResponses(page.map((l) => l.id));
  return NextResponse.json({
    ok: true,
    letters: page.map((l) => publicLetter(l, counts[l.id] ?? 0)),
    more: letters.length > PAGE,
  });
}
