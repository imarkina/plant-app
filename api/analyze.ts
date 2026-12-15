import { analyzePlantImage } from '../src/server/analyze-plant-image';
import { authorizeRequest, isValidImagePayload } from '../src/server/authorize-request';

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const denied = await authorizeRequest(req);
  if (denied) {
    return denied;
  }

  try {
    const { image, mimeType } = await req.json();
    if (!isValidImagePayload(image, mimeType)) {
      return Response.json({ error: 'invalid image' }, { status: 400 });
    }
    const result = await analyzePlantImage(image, mimeType);
    return Response.json({ result });
  } catch (e) {
    console.error('analyze failed:', e);
    return Response.json({ error: 'analysis failed' }, { status: 500 });
  }
}
