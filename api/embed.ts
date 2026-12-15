import { embedText } from '../src/server/embed-text';
import { authorizeRequest, MAX_EMBED_TEXT_LENGTH } from '../src/server/authorize-request';

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const denied = await authorizeRequest(req);
  if (denied) {
    return denied;
  }

  try {
    const { text } = await req.json();

    if (typeof text !== 'string' || !text.trim() || text.length > MAX_EMBED_TEXT_LENGTH) {
      return Response.json({ error: 'invalid text' }, { status: 400 });
    }

    const embedding = await embedText(text);

    return Response.json({ embedding });
  } catch (e) {
    console.error('embed failed:', e);
    return Response.json({ error: 'embed failed' }, { status: 500 });
  }
}
