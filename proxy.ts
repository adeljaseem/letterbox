import { NextResponse, type NextRequest } from 'next/server';

/** First line of defence: no session cookie, no admin pages. Every admin page and action
    also verifies the signed session on the server (lib/auth.ts → requireAdmin). */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/admin') && pathname !== '/admin/login' && !req.cookies.get('bc_admin')) {
    return NextResponse.redirect(new URL('/admin/login', req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ['/admin/:path*'] };
