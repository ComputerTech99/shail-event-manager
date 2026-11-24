/** Organiser session: the cookie holds a SHA-256 of the passcode, never the passcode. Works in proxy and route handlers. */
export const SESSION_COOKIE = 'shail_session';

export async function sessionToken(passcode: string): Promise<string> {
  const data = new TextEncoder().encode(`shail-organiser:${passcode}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time string compare. */
export function sameToken(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** True when the request carries a valid organiser session. No passcode configured = nobody gets in. */
export async function isOrganiser(cookieValue: string | undefined): Promise<boolean> {
  const pass = process.env.DASHBOARD_PASSCODE;
  if (!pass || !cookieValue) return false;
  return sameToken(cookieValue, await sessionToken(pass));
}
