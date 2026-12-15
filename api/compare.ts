import { comparePlants } from '../src/server/compare-plants';
import { authorizeRequest, isValidImagePayload } from '../src/server/authorize-request';

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const denied = await authorizeRequest(req);
  if (denied) {
    return denied;
  }

  try {
    const { base64First, base64Last, analysisFirst, analysisLast, mimeType } = await req.json();

    if (!isValidImagePayload(base64First, mimeType) || !isValidImagePayload(base64Last, mimeType)) {
      return Response.json({ error: 'invalid image' }, { status: 400 });
    }

    const result = await comparePlants({
      base64First,
      base64Last,
      analysisFirst,
      analysisLast,
      mimeType,
    });

    return Response.json({ result });
  } catch (e) {
    console.error('compare failed:', e);
    return Response.json({ error: 'compare failed' }, { status: 500 });
  }
}
