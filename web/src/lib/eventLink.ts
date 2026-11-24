import type { EventConfig } from '../data/types';
import { lumaEventServer, lumaSlug } from './luma';

/** Event platforms we read details from. Server fetches are limited to these hosts (no open proxy / SSRF). */
export const PLATFORMS = [
  { name: 'Luma', hosts: ['lu.ma', 'luma.com'] },
  { name: 'Devfolio', hosts: ['devfolio.co'] },
  { name: 'Unstop', hosts: ['unstop.com'] },
  { name: 'Eventbrite', hosts: ['eventbrite.com', 'eventbrite.co.uk', 'eventbrite.in', 'eventbrite.ca', 'eventbrite.com.au'] },
  { name: 'Meetup', hosts: ['meetup.com'] },
  { name: 'KonfHub', hosts: ['konfhub.com'] },
  { name: 'Townscript', hosts: ['townscript.com'] },
  { name: 'allevents', hosts: ['allevents.in'] },
] as const;

export type PlatformName = (typeof PLATFORMS)[number]['name'];

/** Which supported platform a link belongs to, or null. Accepts links with or without https://. */
export function detectPlatform(input: string): { platform: PlatformName; url: URL } | null {
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`); } catch { return null; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  for (const p of PLATFORMS) {
    if (p.hosts.some((h) => host === h || host.endsWith(`.${h}`))) return { platform: p.name, url };
  }
  return null;
}

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
};

type Json = Record<string, unknown>;
const isEvent = (t: unknown) => (Array.isArray(t) ? t : [t]).some((x) => typeof x === 'string' && /Event$|^Hackathon$/.test(x));

/** schema.org Event objects from a page's JSON-LD blocks (handles arrays and @graph). */
export function jsonLdEvents(html: string): Json[] {
  const out: Json[] = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    try {
      const data = JSON.parse(m[1].trim());
      const stack: unknown[] = [data];
      while (stack.length) {
        const x = stack.pop();
        if (Array.isArray(x)) stack.push(...x);
        else if (x && typeof x === 'object') {
          const o = x as Json;
          if (isEvent(o['@type'])) out.push(o);
          if (Array.isArray(o['@graph'])) stack.push(...(o['@graph'] as unknown[]));
        }
      }
    } catch { /* malformed block: skip */ }
  }
  return out;
}

const meta = (html: string, prop: string) => {
  const m = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`, 'i').exec(html)
    ?? new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, 'i').exec(html);
  return m ? m[1].replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim() : '';
};

/** "ETHIndia 2024 | Devfolio" -> "ETHIndia 2024". */
const stripSite = (t: string) => t.replace(new RegExp(`\\s*[|·–—-]\\s*(${PLATFORMS.map((p) => p.name).join('|')})\\b.*$`, 'i'), '').trim();

/** Event details from any page's HTML: schema.org Event first, Open Graph title as a fallback. */
export function eventFromHtml(html: string): Partial<EventConfig> {
  const ev = jsonLdEvents(html)[0];
  if (ev) {
    const loc = (Array.isArray(ev.location) ? ev.location[0] : ev.location) as Json | undefined;
    const addr = (loc?.address ?? {}) as Json | string;
    const venue = String(loc?.name ?? (typeof addr === 'string' ? addr : addr.addressLocality ?? addr.streetAddress ?? '') ?? '');
    const cap = Number(ev.maximumAttendeeCapacity);
    return {
      name: stripSite(String(ev.name ?? '')),
      date: typeof ev.startDate === 'string' ? fmtDate(ev.startDate) : '',
      venue: /virtual|online/i.test(String(ev.eventAttendanceMode ?? '')) && !venue ? 'Online' : venue.trim(),
      capacity: Number.isFinite(cap) && cap > 0 ? cap : undefined,
    };
  }
  const name = meta(html, 'og:title') || (/<title>([^<]*)<\/title>/i.exec(html)?.[1] ?? '').trim();
  return { name: stripSite(name) };
}

/** Server only: read event details from a supported platform link. */
export async function eventFromLink(input: string): Promise<{ platform: PlatformName; event: Partial<EventConfig>; partial: boolean }> {
  const hit = detectPlatform(input);
  if (!hit) throw new Error(`Paste a link from ${PLATFORMS.map((p) => p.name).join(', ')}, or fill the details in by hand.`);
  if (hit.platform === 'Luma') {
    if (!lumaSlug(hit.url.href)) throw new Error("That doesn't look like a Luma event link.");
    return { platform: 'Luma', event: await lumaEventServer(hit.url.href), partial: false };
  }
  // Follow redirects by hand so every hop stays on a supported platform's host.
  let href = hit.url.href;
  let res: Response | null = null;
  for (let hop = 0; hop < 4; hop++) {
    res = await fetch(href, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ShailEventOps/1.0)', Accept: 'text/html' },
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    const next = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null;
    if (!next) break;
    const resolved = new URL(next, href).href;
    if (!detectPlatform(resolved)) throw new Error(`That ${hit.platform} link redirects off the site. Fill the details in by hand.`);
    href = resolved;
  }
  if (!res) throw new Error(`Couldn't reach ${hit.platform}.`);
  if (!res.ok) throw new Error(`${hit.platform} answered ${res.status}. Check that the event page is public.`);
  const html = (await res.text()).slice(0, 2_000_000);
  const event = eventFromHtml(html);
  if (!event.name) throw new Error(`Couldn't find event details on that ${hit.platform} page. Fill them in by hand.`);
  return { platform: hit.platform, event: { ...event, lumaUrl: null }, partial: !event.date || !event.venue };
}

/** Browser: asks our server route. */
export async function fetchEventLink(url: string) {
  const res = await fetch(`/api/event-link?url=${encodeURIComponent(url)}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Couldn't read that link (${res.status}).`);
  return body as { platform: PlatformName; event: Partial<EventConfig>; partial: boolean };
}
