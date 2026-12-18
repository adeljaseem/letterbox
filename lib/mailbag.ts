import 'server-only';
import type { Letter, Response } from './store';
import { excerpt } from './letters';

/** What the public mailbag may show of a letter: never the keys, status or anything internal. */
export function publicLetter(l: Letter, responses: number) {
  return {
    id: l.id,
    title: l.title,
    excerpt: excerpt(l.body, 240),
    nickname: l.nickname,
    category: l.category,
    sentAt: l.created_at,
    responses,
  };
}
export function publicResponse(r: Response) {
  return { id: r.id, body: r.body, nickname: r.nickname, createdAt: r.created_at };
}
