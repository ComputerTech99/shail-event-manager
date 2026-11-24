import { SESSION_COOKIE, sameToken, sessionToken } from '@/lib/session';

const WEEK = 60 * 60 * 24 * 7;
const attempts = new Map<string, { n: number; at: number }>();

/** Sign in: { passcode } -> session cookie (httpOnly). Slows down guessing: 5 tries per 10 minutes per IP. */
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  const a = attempts.get(ip);
  if (a && Date.now() - a.at < 600_000 && a.n >= 5) return Response.json({ error: 'Too many tries. Wait ten minutes.' }, { status: 429 });

  const pass = process.env.DASHBOARD_PASSCODE;
  const { passcode } = await req.json().catch(() => ({ passcode: '' }));
  if (!pass) return Response.json({ error: 'Sign-in is not configured on this server.' }, { status: 503 });
  const ok = typeof passcode === 'string' && sameToken(await sessionToken(passcode), await sessionToken(pass));
  if (!ok) {
    attempts.set(ip, { n: (a && Date.now() - a.at < 600_000 ? a.n : 0) + 1, at: Date.now() });
    return Response.json({ error: "That passcode isn't right." }, { status: 401 });
  }
  attempts.delete(ip);
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : '';
  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': `${SESSION_COOKIE}=${await sessionToken(pass)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${WEEK}${secure}`,
    },
  });
}

/** Sign out. */
export async function DELETE() {
  return new Response(null, { status: 204, headers: { 'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` } });
}
