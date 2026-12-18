/** Shared constants and validation. Safe to import on the client. */
import { z } from 'zod';

/** Optional, only you see it. Helps you sort the inbox. */
export const CATEGORIES = ['Random thoughts', 'Life updates', 'Questions', 'Happy things', 'Beautiful disasters', 'Just because'] as const;
export type Category = (typeof CATEGORIES)[number];

/** The "Open when…" envelopes on the post office desk. */
export const OPEN_WHEN = [
  { label: 'Open when you have something exciting to share.', prompt: 'Tell me the best thing that happened lately, but report it like breaking news.', color: '#D4AF72' },
  { label: 'Open when your brain won’t shut up.', prompt: 'Empty the 2 AM thought here. The one that keeps looping. I’ll hold it for a bit.', color: '#D9A6A6' },
  { label: 'Open when you feel a little lost.', prompt: 'What are you figuring out lately? Thinking out loud totally counts.', color: '#65778B' },
  { label: 'Open when something ridiculous happens.', prompt: 'Describe the most ridiculous thing you saw recently. Details, please. All of them.', color: '#B77B83' },
  { label: 'Open when you want to tell a stranger something.', prompt: 'What’s an opinion you have that you rarely say out loud?', color: '#A6A18A' },
  { label: 'Open when you have absolutely nothing to say.', prompt: 'Perfect. Tell me about today in exactly five things you noticed.', color: '#E8D9CB' },
] as const;

/** The "surprise me" pool. */
export const PROMPTS = [
  ...OPEN_WHEN.map((o) => o.prompt),
  'A perspective that changed for me…',
  'Something I believe that most people don’t…',
  'A question I keep coming back to…',
  'A small thing I noticed today…',
  'If I could add one rule to the world, it would be…',
  'The most underrated thing in life is…',
];

/** Generous ceiling so nobody feels limited, but a single request can't be enormous. */
export const MAX_BODY = 50_000;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const letterSchema = z.object({
  title: optionalText(200),
  body: z.string().trim().min(2, 'Write at least a few words.').max(MAX_BODY, 'That is a very long letter! Please split it into two.'),
  /** Empty = anonymous. A nickname, never a real identity requirement. */
  nickname: optionalText(40),
  category: z.enum(CATEGORIES).optional().nullable(),
  // Spam traps
  website: z.string().max(0, 'spam').optional(),
  startedAt: z.number().int().positive(),
});
export type LetterInput = z.input<typeof letterSchema>;

export const replySchema = z.object({
  body: z.string().trim().min(1, 'Write a reply first.').max(MAX_BODY),
});

/** A stranger writing back to a letter in the mailbag. */
export const MAX_RESPONSE = 10_000;
export const responseSchema = z.object({
  body: z.string().trim().min(2, 'Write at least a few words.').max(MAX_RESPONSE, 'That is a long one! Please keep it under 10,000 characters.'),
  nickname: optionalText(40),
  website: z.string().max(0, 'spam').optional(),
  startedAt: z.number().int().positive(),
});

export function excerpt(text: string, n = 160) {
  const t = text.replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
}
