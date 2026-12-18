'use client';
/** Everything a visitor needs is remembered in this browser only: no account, no email.
    The secret mailbox keys are sent to /api/mailbox only to fetch their own letters and replies. */
export interface SavedLetter {
  token: string;
  title: string | null;
  sentAt: string;
}
const KEY = 'bc-my-letters-v1';
const PENPAL = 'bc-penpal-v1';
const READ = 'bc-read-replies-v1';

function get<T>(k: string, fallback: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function set(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

export function loadSaved(): SavedLetter[] {
  const v = get<SavedLetter[]>(KEY, []);
  return Array.isArray(v) ? v.filter((x) => x && typeof x.token === 'string') : [];
}
export function saveLetter(l: SavedLetter) {
  set(KEY, [l, ...loadSaved().filter((x) => x.token !== l.token)].slice(0, 50));
}
export function forgetLetter(token: string) {
  set(
    KEY,
    loadSaved().filter((x) => x.token !== token),
  );
}
export function isPenPal() {
  return get<boolean>(PENPAL, false);
}
export function markPenPal() {
  set(PENPAL, true);
}
export function readReplyIds(): string[] {
  return get<string[]>(READ, []);
}
export function markRepliesRead(ids: string[]) {
  set(READ, [...new Set([...readReplyIds(), ...ids])].slice(-500));
}
/** Accepts a whole key link or just the code at the end of it. */
export function tokenFrom(input: string): string | null {
  const m = input.trim().match(/([A-Za-z0-9_-]{43})\/?(?:\?.*)?$/);
  return m ? m[1] : null;
}
