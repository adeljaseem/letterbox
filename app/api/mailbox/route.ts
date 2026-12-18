import { NextResponse } from 'next/server';
import { z } from 'zod';
import { store } from '@/lib/store';
import { hashKey, hashToken, looksLikeToken } from '@/lib/security';
import { clientIp } from '@/lib/auth';
import { siteUrl } from '@/lib/config';

export const dynamic = 'force-dynamic';

const body = z.object({ tokens: z.array(z.string().max(64)).max(50) });

/** "Your mail": given the secret mailbox keys saved on a device, return those letters and any replies.
    Each key only ever unlocks its own letter; unknown keys return nothing. */
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Unsupported request.' }, { status: 400 });
  const s = store();
  const key = hashKey('mailbox:' + (await clientIp()));
  if ((await s.countEvents('mailbox', key, new Date(Date.now() - 3600_000).toISOString())) >= 120)
    return NextResponse.json({ ok: false, error: 'Please try again in a little while.' }, { status: 429 });
  await s.recordEvent('mailbox', key);

  const tokens = [...new Set(parsed.data.tokens.filter(looksLikeToken))];
  const byHash = new Map(tokens.map((t) => [hashToken(t), t]));
  const found = await s.findManyByTokenHash([...byHash.keys()]);
  const letters = found.map((f) => ({
    token: byHash.get(f.hash)!,
    title: f.letter.title,
    body: f.letter.body,
    sentAt: f.letter.created_at,
    replies: f.replies.map((r) => ({ id: r.id, body: r.body, createdAt: r.created_at })),
    responses: f.responses.map((r) => ({ id: r.id, body: r.body, nickname: r.nickname, createdAt: r.created_at })),
  }));
  return NextResponse.json({ ok: true, letters, missing: tokens.filter((t) => !letters.some((l) => l.token === t)) });
}

/** The writer deletes their own letter (and everything under it) using its secret key. */
export async function DELETE(req: Request) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (origin && new URL(origin).host !== host && origin !== siteUrl())
    return NextResponse.json({ ok: false, error: 'Unsupported request.' }, { status: 403 });
  const parsed = z.object({ token: z.string().max(64) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success || !looksLikeToken(parsed.data.token)) return NextResponse.json({ ok: false, error: 'Unsupported request.' }, { status: 400 });
  const s = store();
  const key = hashKey('mailbox-delete:' + (await clientIp()));
  if ((await s.countEvents('mailbox-delete', key, new Date(Date.now() - 3600_000).toISOString())) >= 30)
    return NextResponse.json({ ok: false, error: 'Please try again in a little while.' }, { status: 429 });
  await s.recordEvent('mailbox-delete', key);
  const letter = await s.findByTokenHash(hashToken(parsed.data.token));
  if (letter) await s.deleteLetter(letter.id);
  // Same answer either way, so a key can't be probed.
  return NextResponse.json({ ok: true });
}
