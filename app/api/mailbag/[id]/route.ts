import { NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { responseSchema } from '@/lib/letters';
import { hashKey } from '@/lib/security';
import { clientIp } from '@/lib/auth';
import { siteUrl } from '@/lib/config';
import { publicResponse } from '@/lib/mailbag';

export const dynamic = 'force-dynamic';

const HOURLY_LIMIT = 6;
const DAILY_LIMIT = 20;
const MIN_SECONDS = 3;
const MAX_LINKS = 3;

function fail(status: number, error: string, field?: string) {
  return NextResponse.json({ ok: false, error, field }, { status });
}

async function findPublic(id: string) {
  const l = await store().getLetter(id);
  return l && l.is_public === true ? l : null;
}

/** One letter from the mailbag, whole, with the answers strangers have written to it. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = await findPublic(id);
  if (!l) return fail(404, 'That letter isn’t in the mailbag any more.');
  const responses = await store().listResponses(l.id);
  return NextResponse.json({
    ok: true,
    letter: { id: l.id, title: l.title, body: l.body, nickname: l.nickname, category: l.category, sentAt: l.created_at },
    responses: responses.map(publicResponse),
  });
}

/** A stranger writes back to a letter in the mailbag. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return fail(415, 'Unsupported request.');
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (origin && new URL(origin).host !== host && origin !== siteUrl()) return fail(403, 'Unsupported request.');
  const raw = await req.text();
  if (raw.length > 30_000) return fail(413, 'That is a long one! Please keep it shorter.');
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail(400, 'Something went wrong. Please try again.');
  }
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = String(issue?.path[0] ?? '');
    if (field === 'website') return NextResponse.json({ ok: true });
    return fail(400, issue?.message ?? 'Please check what you wrote and try again.', field);
  }
  const d = parsed.data;
  if (Date.now() - d.startedAt < MIN_SECONDS * 1000) return fail(429, 'Whoa, that was quick! Take a breath and send it again.');
  if ((d.body.match(/https?:\/\//gi) ?? []).length > MAX_LINKS) return fail(400, 'Please keep links to a minimum.', 'body');

  const { id } = await params;
  const l = await findPublic(id);
  if (!l) return fail(404, 'That letter isn’t in the mailbag any more.');

  const s = store();
  const key = hashKey('response:' + (await clientIp()));
  const [hour, day] = await Promise.all([
    s.countEvents('response', key, new Date(Date.now() - 3600_000).toISOString()),
    s.countEvents('response', key, new Date(Date.now() - 86400_000).toISOString()),
  ]);
  if (hour >= HOURLY_LIMIT || day >= DAILY_LIMIT) return fail(429, 'You’ve written a lot of answers today. Please come back a bit later.');

  try {
    const r = await s.addResponse({ letter_id: l.id, body: d.body, nickname: d.nickname });
    await s.recordEvent('response', key);
    return NextResponse.json({ ok: true, response: publicResponse(r) });
  } catch (e) {
    console.error('Saving response failed', e);
    return fail(500, 'The mailbag jammed for a moment. Please try again.');
  }
}
