import { lumaEventServer, lumaSlug } from '@/lib/luma';

export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get('url') ?? '';
  if (!lumaSlug(url)) return Response.json({ error: "That doesn't look like a Luma link." }, { status: 400 });
  try {
    return Response.json({ event: await lumaEventServer(url) });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'Luma could not be reached.' }, { status: 502 });
  }
}
