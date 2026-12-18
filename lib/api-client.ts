'use client';
/* Talks to the site's API. In the static preview build (NEXT_PUBLIC_DEMO=1) there is no server,
   so letters are kept in this browser only and a sample reply appears after a short while. */
import type { MailLetter } from '@/components/scene/panels';

export const DEMO = process.env.NEXT_PUBLIC_DEMO === '1';

type PostResult = { ok: boolean; token?: string | null; error?: string; field?: string };
const DEMO_KEY = 'bc-demo-letters-v1';
const DEMO_REPLY_AFTER_MS = 30_000;

function demoLoad(): MailLetter[] {
  try {
    return JSON.parse(localStorage.getItem(DEMO_KEY) || '[]');
  } catch {
    return [];
  }
}
function demoSave(l: MailLetter[]) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(l));
  } catch {}
}
function demoToken() {
  const a = new Uint8Array(32);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function postLetter(payload: Record<string, unknown>): Promise<PostResult> {
  if (!DEMO) {
    const r = await fetch('/api/letters', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await r.json().catch(() => null);
    return r.ok && data?.ok ? data : { ok: false, error: data?.error, field: data?.field };
  }
  await new Promise((r) => setTimeout(r, 600));
  const body = String(payload.body ?? '').trim();
  if (body.length < 2) return { ok: false, error: 'Write at least a few words.', field: 'body' };
  const token = demoToken();
  const all = demoLoad();
  all.unshift({ token, title: String(payload.title ?? '').trim() || null, body, sentAt: new Date().toISOString(), replies: [] });
  demoSave(all);
  return { ok: true, token };
}

export async function fetchMailbox(tokens: string[]): Promise<{ ok: boolean; letters: MailLetter[] }> {
  if (!DEMO) {
    const r = await fetch('/api/mailbox', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tokens }) });
    const data = await r.json().catch(() => null);
    if (!r.ok || !data?.ok) throw new Error('mailbox');
    return data;
  }
  const all = demoLoad();
  const now = Date.now();
  let changed = false;
  for (const l of all) {
    if (!l.replies.length && now - new Date(l.sentAt).getTime() > DEMO_REPLY_AFTER_MS) {
      l.replies.push({
        id: 'demo-' + l.token.slice(0, 8),
        createdAt: new Date().toISOString(),
        body:
          'This is only a preview of the letterbox, so this reply was written in advance.\n\nOn the real site, the keeper reads your letter in a private inbox, and if it sparks something, writes back. The reply waits for you right here, in Your mail.',
      });
      changed = true;
    }
  }
  if (changed) demoSave(all);
  return {
    ok: true,
    letters: all.filter((l) => tokens.includes(l.token)).map((l) => ({ ...l, responses: demoResponsesFor('mine-' + l.token.slice(0, 12)) })),
  };
}

/* ------------------------------------------------------------------ */
/* The public mailbag                                                  */
/* ------------------------------------------------------------------ */
export type BagLetter = {
  id: string;
  title: string | null;
  excerpt: string;
  nickname: string | null;
  category: string | null;
  sentAt: string;
  responses: number;
};
export type BagLetterFull = { id: string; title: string | null; body: string; nickname: string | null; category: string | null; sentAt: string };
export type BagResponse = { id: string; body: string; nickname: string | null; createdAt: string };

const DEMO_RESP_KEY = 'bc-demo-responses-v1';
const day = 86400_000;
/** Sample letters for the preview only, so the mailbag isn't empty. */
const DEMO_SEEDS: (BagLetterFull & { seeded: BagResponse[] })[] = [
  {
    id: 'sample-umbrellas',
    title: 'On borrowed umbrellas',
    body:
      'Someone lent me an umbrella at a bus stop today and walked off into the rain before I could ask how to return it.\n\nI keep thinking about how many small kindnesses are like that: handed over and never collected. Maybe the point is to pass the umbrella on, not to give it back.',
    nickname: 'a damp sparrow',
    category: 'Random thoughts',
    sentAt: new Date(Date.now() - 2 * day).toISOString(),
    seeded: [
      {
        id: 'sample-r1',
        body: 'I have a drawer of umbrellas like that. I give one away every monsoon. It feels like keeping a promise to strangers.',
        nickname: null,
        createdAt: new Date(Date.now() - day).toISOString(),
      },
    ],
  },
  {
    id: 'sample-tea',
    title: null,
    body:
      'Is it strange that the quietest part of my day is the two minutes the kettle takes to boil? I don’t look at my phone. I just listen to it start to sing. I think I would like more of my life to feel like those two minutes.',
    nickname: null,
    category: 'Just because',
    sentAt: new Date(Date.now() - 4 * day).toISOString(),
    seeded: [],
  },
  {
    id: 'sample-letters',
    title: 'Why I stopped finishing books',
    body:
      'I used to force myself to the last page of everything. This year I gave myself permission to stop when a book stops speaking to me.\n\nI have read more, not less. It turns out I was not lazy, just tired of being polite to books.',
    nickname: 'margin notes',
    category: 'Beautiful disasters',
    sentAt: new Date(Date.now() - 6 * day).toISOString(),
    seeded: [
      {
        id: 'sample-r2',
        body: '“Tired of being polite to books” — I am stealing this, thank you.',
        nickname: 'a fellow quitter',
        createdAt: new Date(Date.now() - 5 * day).toISOString(),
      },
      {
        id: 'sample-r3',
        body: 'I do the opposite and read the last page first. If I like the ending, I earn my way to it.',
        nickname: null,
        createdAt: new Date(Date.now() - 3 * day).toISOString(),
      },
    ],
  },
];

function demoResponses(): Record<string, BagResponse[]> {
  try {
    return JSON.parse(localStorage.getItem(DEMO_RESP_KEY) || '{}');
  } catch {
    return {};
  }
}
function demoBag(): BagLetterFull[] {
  const mine = demoLoad().map((l) => ({
    id: 'mine-' + l.token.slice(0, 12),
    title: l.title,
    body: l.body,
    nickname: null,
    category: null,
    sentAt: l.sentAt,
  }));
  return [...mine, ...DEMO_SEEDS].sort((a, b) => b.sentAt.localeCompare(a.sentAt));
}
function demoResponsesFor(id: string): BagResponse[] {
  const seeded = DEMO_SEEDS.find((d) => d.id === id)?.seeded ?? [];
  return [...seeded, ...(demoResponses()[id] ?? [])];
}
const summary = (t: string) => {
  const x = t.replace(/\s+/g, ' ').trim();
  return x.length > 240 ? x.slice(0, 239).trimEnd() + '…' : x;
};

export async function fetchMailbag(before?: string): Promise<{ letters: BagLetter[]; more: boolean }> {
  if (!DEMO) {
    const r = await fetch('/api/mailbag' + (before ? '?before=' + encodeURIComponent(before) : ''));
    const data = await r.json().catch(() => null);
    if (!r.ok || !data?.ok) throw new Error(data?.error || 'mailbag');
    return data;
  }
  await new Promise((r) => setTimeout(r, 300));
  const all = demoBag().filter((l) => !before || l.sentAt < before);
  return {
    letters: all.slice(0, 20).map((l) => ({ ...l, excerpt: summary(l.body), responses: demoResponsesFor(l.id).length })),
    more: all.length > 20,
  };
}

export async function fetchBagLetter(id: string): Promise<{ letter: BagLetterFull; responses: BagResponse[] }> {
  if (!DEMO) {
    const r = await fetch('/api/mailbag/' + encodeURIComponent(id));
    const data = await r.json().catch(() => null);
    if (!r.ok || !data?.ok) throw new Error(data?.error || 'letter');
    return data;
  }
  const letter = demoBag().find((l) => l.id === id);
  if (!letter) throw new Error('That letter isn’t in the mailbag any more.');
  return { letter, responses: demoResponsesFor(id) };
}

export async function postResponse(id: string, payload: Record<string, unknown>): Promise<{ ok: boolean; response?: BagResponse; error?: string; field?: string }> {
  if (!DEMO) {
    const r = await fetch('/api/mailbag/' + encodeURIComponent(id), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await r.json().catch(() => null);
    return r.ok && data?.ok ? data : { ok: false, error: data?.error ?? 'Something went wrong. Please try again.', field: data?.field };
  }
  await new Promise((r) => setTimeout(r, 500));
  const body = String(payload.body ?? '').trim();
  if (body.length < 2) return { ok: false, error: 'Write at least a few words.', field: 'body' };
  const response: BagResponse = {
    id: 'demo-r-' + Math.random().toString(36).slice(2, 10),
    body,
    nickname: String(payload.nickname ?? '').trim() || null,
    createdAt: new Date().toISOString(),
  };
  const all = demoResponses();
  (all[id] ??= []).push(response);
  try {
    localStorage.setItem(DEMO_RESP_KEY, JSON.stringify(all));
  } catch {}
  return { ok: true, response };
}

/** Delete one of your own letters for good (from the mailbag too), using its key. */
export async function deleteMyLetter(token: string): Promise<boolean> {
  if (!DEMO) {
    const r = await fetch('/api/mailbox', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
    return r.ok;
  }
  demoSave(demoLoad().filter((l) => l.token !== token));
  const all = demoResponses();
  delete all['mine-' + token.slice(0, 12)];
  try {
    localStorage.setItem(DEMO_RESP_KEY, JSON.stringify(all));
  } catch {}
  return true;
}
