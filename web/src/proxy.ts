import { NextResponse, type NextRequest } from 'next/server';
import { isOrganiser, SESSION_COOKIE } from '@/lib/session';

/** The organiser dashboard and the demo-call endpoint need a passcode session (Firebase Auth can replace this later). */
export async function proxy(request: NextRequest) {
  if (await isOrganiser(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Sign in as an organiser first.' }, { status: 401 });
  }
  const login = new URL('/login', request.url);
  login.searchParams.set('next', request.nextUrl.pathname);
  return NextResponse.redirect(login);
}

export const config = { matcher: ['/app/:path*', '/app', '/api/demo-call'] };
