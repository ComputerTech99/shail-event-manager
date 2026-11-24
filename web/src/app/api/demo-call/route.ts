/**
 * Dashboard "Demo call": server-side proxy to the backend's demoCall function.
 * The admin token lives only in server env (web/.env.local, App Hosting secret); the browser never sees it
 * and never talks to Bolna or Firestore. The backend enqueues through the dialer (calling window, 2 at a time).
 */
const BASE = process.env.SHAIL_API_BASE;
const TOKEN = process.env.SHAIL_ADMIN_TOKEN;
let lastStart = 0; // per server instance; the backend enforces the real limit

async function backend(body: Record<string, unknown>) {
  if (!BASE || !TOKEN) return Response.json({ error: 'Demo calls are not configured on this server.' }, { status: 503 });
  const res = await fetch(`${BASE}/demoCall`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) return Response.json({ error: data.message ?? `Backend answered ${res.status}.` }, { status: 502 });
  return Response.json(data);
}

export async function POST() {
  if (Date.now() - lastStart < 60_000) return Response.json({ error: 'A demo call just started. Give it a minute.' }, { status: 429 });
  lastStart = Date.now();
  return backend({ action: 'start' });
}

export async function GET(req: Request) {
  const since = Number(new URL(req.url).searchParams.get('since') ?? 0);
  return backend({ action: 'status', since });
}
