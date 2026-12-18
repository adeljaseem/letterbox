import 'server-only';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** Central place for environment settings. Server only. */

const isProd = process.env.NODE_ENV === 'production';
export const DATA_DIR = path.join(process.cwd(), '.data');

export function supabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Local file storage is for trying the site on your own computer only. */
export function localModeAllowed() {
  return !isProd || process.env.ALLOW_LOCAL_STORE === '1';
}

let devSecret: string | null = null;
function localDevSecret() {
  if (devSecret) return devSecret;
  mkdirSync(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, 'dev-secret');
  if (!existsSync(file)) writeFileSync(file, randomBytes(48).toString('base64url'), { mode: 0o600 });
  devSecret = readFileSync(file, 'utf8').trim();
  return devSecret;
}

/** Signs admin sessions and hashes IP addresses. */
export function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (isProd) throw new Error('SESSION_SECRET must be set (at least 32 characters).');
  return localDevSecret();
}

/** 32-byte key for encrypting stored reply links at rest. */
export function emailKey(): Buffer {
  const k = process.env.EMAIL_ENCRYPTION_KEY;
  if (k) {
    const buf = Buffer.from(k, 'base64');
    if (buf.length !== 32) throw new Error('EMAIL_ENCRYPTION_KEY must be 32 bytes, base64 encoded.');
    return buf;
  }
  if (isProd) throw new Error('EMAIL_ENCRYPTION_KEY must be set.');
  return Buffer.from(localDevSecret().padEnd(64, 'x')).subarray(0, 32);
}

export function siteUrl() {
  return (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
}

export const DEV_ADMIN_PASSWORD = 'dear-stranger-dev';
