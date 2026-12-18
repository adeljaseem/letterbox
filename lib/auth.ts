import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { DEV_ADMIN_PASSWORD } from './config';
import { hashKey, safeEqual, sign, unsign, verifyPassword } from './security';
import { store } from './store';

export const SESSION_COOKIE = 'bc_admin';
const SESSION_HOURS = 12;

export async function clientIp() {
  const h = await headers();
  return (h.get('x-forwarded-for')?.split(',')[0] || h.get('x-real-ip') || 'unknown').trim();
}

/** Admin password: ADMIN_PASSWORD_HASH (recommended). Local trial without it uses the dev password. */
function checkPassword(password: string) {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (hash) return verifyPassword(password, hash);
  if (process.env.NODE_ENV === 'production') return false;
  return safeEqual(password, DEV_ADMIN_PASSWORD);
}

export async function login(password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const s = store();
  const key = hashKey('login:' + (await clientIp()));
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  if ((await s.countEvents('login_fail', key, since)) >= 5)
    return { ok: false, error: 'Too many tries. Please wait 15 minutes and try again.' };
  if (!password || !checkPassword(password)) {
    await s.recordEvent('login_fail', key);
    return { ok: false, error: 'That password isn’t right.' };
  }
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  (await cookies()).set(SESSION_COOKIE, sign({ role: 'admin', exp }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  });
  return { ok: true };
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isAdmin() {
  const v = unsign<{ role: string; exp: number }>((await cookies()).get(SESSION_COOKIE)?.value);
  return Boolean(v && v.role === 'admin' && v.exp > Date.now());
}

/** Call at the top of every admin page and every admin action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login');
}
