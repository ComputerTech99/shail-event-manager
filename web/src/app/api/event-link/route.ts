import { detectPlatform, eventFromLink, PLATFORMS } from '@/lib/eventLink';

export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get('url') ?? '';
  if (!detectPlatform(url)) {
    return Response.json({ error: `Paste a link from ${PLATFORMS.map((p) => p.name).join(', ')}.` }, { status: 400 });
  }
  try {
    return Response.json(await eventFromLink(url));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'That page could not be read.' }, { status: 502 });
  }
}
