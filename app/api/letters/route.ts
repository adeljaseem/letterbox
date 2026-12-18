import { NextResponse } from 'next/server';
import { letterSchema } from '@/lib/letters';
import { store } from '@/lib/store';
import { encryptText, hashKey, newReplyToken } from '@/lib/security';
import { clientIp } from '@/lib/auth';
import { newLetterEmail, sendEmail } from '@/lib/email';
import { siteUrl } from '@/lib/config';

export const dynamic = 'force-dynamic';

const HOURLY_LIMIT = 5;
const DAILY_LIMIT = 15;
const MIN_SECONDS = 3;
const MAX_LINKS = 8;

function fail(status: number, error: string, field?: string) {
  return NextResponse.json({ ok: false, error, field }, { status });
}

export async function POST(req: Request) {
  const type = req.headers.get('content-type') ?? '';
  const isForm = type.includes('application/x-www-form-urlencoded');
  if (!type.includes('application/json') && !isForm) return fail(415, 'Unsupported request.');
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (origin && new URL(origin).host !== host && origin !== siteUrl()) return fail(403, 'Unsupported request.');
  const raw = await req.text();
  if (raw.length > 120_000) return fail(413, 'That letter is too big to post in one go. Please split it into two.');

  let json: unknown;
  try {
    if (isForm) {
      // Fallback for browsers without JavaScript: a plain HTML form post.
      const f = new URLSearchParams(raw);
      json = {
        title: f.get('title') ?? '',
        body: f.get('body') ?? '',
        nickname: f.get('nickname') ?? '',
        category: f.get('category') || null,
        website: f.get('website') ?? '',
        startedAt: Number(f.get('startedAt')) || 1,
      };
    } else json = JSON.parse(raw);
  } catch {
    return fail(400, 'Something went wrong reading your letter. Please try again.');
  }
  const res = await handle(req, json);
  if (!isForm) return res;
  // No-JS: send the browser to a page instead of showing JSON.
  const data = (await res.json()) as { ok: boolean; token?: string | null; error?: string };
  const to = data.ok ? `/reply/${data.token ?? ''}?sent=1` : `/?error=${encodeURIComponent(data.error ?? 'Please try again.')}`;
  return NextResponse.redirect(new URL(to, siteUrl()), 303);
}

async function handle(req: Request, json: unknown) {
  const parsed = letterSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = String(issue?.path[0] ?? '');
    // Bots that fill the hidden field get a polite, generic answer.
    if (field === 'website') return NextResponse.json({ ok: true, token: null });
    return fail(400, issue?.message ?? 'Please check your letter and try again.', field);
  }
  const d = parsed.data;

  // Filled in implausibly fast → almost certainly automated.
  if (Date.now() - d.startedAt < MIN_SECONDS * 1000) return fail(429, 'Whoa, that was quick! Take a breath and press send again.');
  if ((d.body.match(/https?:\/\//gi) ?? []).length > MAX_LINKS) return fail(400, 'That letter has a lot of links in it. Please remove some and try again.', 'body');

  const s = store();
  const key = hashKey('letter:' + (await clientIp()));
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const dayAgo = new Date(Date.now() - 86400_000).toISOString();
  const [hour, day] = await Promise.all([s.countEvents('letter', key, hourAgo), s.countEvents('letter', key, dayAgo)]);
  if (hour >= HOURLY_LIMIT || day >= DAILY_LIMIT)
    return fail(429, 'The mailbox is a little full from your direction right now. Please try again a bit later.');

  const { token, hash } = newReplyToken();
  try {
    await s.createLetter({
      title: d.title,
      body: d.body,
      nickname: d.nickname,
      category: d.category ?? null,
      reply_token_hash: hash,
      reply_token_encrypted: encryptText(token),
      is_public: true,
    });
    await s.recordEvent('letter', key);
  } catch (e) {
    console.error('Saving letter failed', e);
    return fail(500, 'The mailbox jammed for a moment and your letter was not sent. Please try again.');
  }

  const notify = process.env.ADMIN_NOTIFY_EMAIL;
  if (notify) {
    const m = newLetterEmail();
    sendEmail(notify, m.subject, m.html, m.text).catch(() => undefined);
  }
  return NextResponse.json({ ok: true, token });
}
