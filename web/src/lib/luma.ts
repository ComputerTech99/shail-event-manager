import type { EventConfig } from '../data/types';

/** "https://lu.ma/hack2026?tk=x" or "luma.com/hack2026" -> "hack2026". */
export function lumaSlug(input: string): string | null {
  const m = /(?:^|\/\/|\s)(?:www\.)?(?:lu\.ma|luma\.com)\/(?:event\/)?([A-Za-z0-9_-]+)/i.exec(input.trim());
  return m ? m[1] : null;
}

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
};

/** Server only: Luma blocks browsers (CORS), so /api/luma calls this. */
export async function lumaEventServer(url: string): Promise<Partial<EventConfig>> {
  const slug = lumaSlug(url);
  if (!slug) throw new Error("That doesn't look like a Luma link.");
  const res = await fetch(`https://api.lu.ma/url?url=${encodeURIComponent(slug)}`, {
    headers: { 'User-Agent': 'ShailEventOps/1.0', Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Luma answered ${res.status}. Check the link is public.`);
  const body = await res.json();
  const ev = body?.data?.event ?? body?.event;
  if (!ev?.name) throw new Error('Luma returned no event for that link.');
  const geo = ev.geo_address_info ?? {};
  return {
    name: String(ev.name),
    date: ev.start_at ? fmtDate(ev.start_at) : '',
    venue: String(geo.city_state ?? geo.city ?? geo.address ?? geo.full_address ?? ''),
    capacity: Number(body?.data?.ticket_info?.max_capacity ?? ev.max_capacity) || undefined,
    lumaUrl: `https://lu.ma/${slug}`,
  };
}

/** Browser: asks our server route. */
export async function fetchLuma(url: string): Promise<Partial<EventConfig>> {
  const res = await fetch(`/api/luma?url=${encodeURIComponent(url)}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Couldn't read that Luma link (${res.status}).`);
  return body.event;
}
