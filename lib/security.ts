import 'server-only';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { emailKey, sessionSecret } from './config';

/** Secret reply links: the link carries the token, the database keeps only its SHA-256 hash. */
export function newReplyToken() {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashToken(token) };
}
export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
export function looksLikeToken(t: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(t);
}

/** AES-256-GCM so the copy of each reply link kept for the owner is never stored in plain text. */
export function encryptText(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', emailKey(), iv);
  const enc = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), enc.toString('base64url')].join('.');
}
export function decryptText(blob: string | null): string | null {
  if (!blob) return null;
  try {
    const [v, iv, tag, enc] = blob.split('.');
    if (v !== 'v1') return null;
    const d = createDecipheriv('aes-256-gcm', emailKey(), Buffer.from(iv, 'base64url'));
    d.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([d.update(Buffer.from(enc, 'base64url')), d.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** IP addresses are only kept as a keyed hash, for rate limiting. */
export function hashKey(value: string) {
  return createHmac('sha256', sessionSecret()).update(value).digest('hex').slice(0, 40);
}

/** Admin password hashes look like scrypt$<salt>$<hash>. Create one with `npm run hash-password`. */
export function verifyPassword(password: string, stored: string) {
  if (stored.startsWith('scrypt$')) {
    const [, salt, hash] = stored.split('$');
    if (!salt || !hash) return false;
    const want = Buffer.from(hash, 'base64url');
    const got = scryptSync(password, Buffer.from(salt, 'base64url'), want.length, { N: 16384, r: 8, p: 1 });
    return want.length === got.length && timingSafeEqual(want, got);
  }
  return false;
}
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Signed session value: base64url(json).signature */
export function sign(payload: object) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', sessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}
export function unsign<T>(value: string | undefined): T | null {
  if (!value) return null;
  const [body, sig] = value.split('.');
  if (!body || !sig) return null;
  const want = createHmac('sha256', sessionSecret()).update(body).digest('base64url');
  if (!safeEqual(want, sig)) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}
