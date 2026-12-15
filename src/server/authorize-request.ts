/**
 * Проверка доступа к Vercel-функциям, которые тратят квоту Gemini (/api/analyze,
 * /api/compare, /api/embed). Раньше они были открыты всем, у кого есть адрес сайта.
 *
 * Пускаем два вида вызывающих:
 * - браузер вошедшего пользователя — `Authorization: Bearer <access_token Supabase>`,
 *   токен проверяется запросом к Supabase Auth;
 * - свои серверы (агент plant-ai, скрипты в scripts/) — `X-Proxy-Secret`, тот же
 *   секрет, что уже закрывает /api/gemini.
 */

export type AuthEnv = {
  supabaseUrl: string | undefined;
  supabaseAnonKey: string | undefined;
  proxySecret: string | undefined;
};

export function readAuthEnv(): AuthEnv {
  return {
    supabaseUrl: process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL,
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY,
    proxySecret: process.env.GEMINI_PROXY_SECRET,
  };
}

/** Сравнение без раннего выхода, чтобы по времени ответа нельзя было подбирать секрет. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

const unauthorized = () => Response.json({ error: 'not authorized' }, { status: 401 });

/** Возвращает Response с ошибкой, если доступа нет, или null, если можно продолжать. */
export async function authorizeRequest(
  req: Request,
  env: AuthEnv = readAuthEnv(),
  fetchImpl: typeof fetch = fetch,
): Promise<Response | null> {
  const proxySecret = req.headers.get('X-Proxy-Secret');
  if (proxySecret && env.proxySecret && safeEqual(proxySecret, env.proxySecret)) {
    return null;
  }

  const authorization = req.headers.get('Authorization') ?? '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice('Bearer '.length).trim() : '';
  if (!token) {
    return unauthorized();
  }

  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    console.error('authorizeRequest: SUPABASE_URL / SUPABASE_ANON_KEY are not configured');
    return Response.json({ error: 'auth is not configured' }, { status: 500 });
  }

  try {
    const response = await fetchImpl(new URL('/auth/v1/user', env.supabaseUrl), {
      headers: { Authorization: `Bearer ${token}`, apikey: env.supabaseAnonKey },
    });
    return response.ok ? null : unauthorized();
  } catch (e) {
    console.error('authorizeRequest: Supabase Auth is unreachable', e);
    return Response.json({ error: 'auth unavailable' }, { status: 503 });
  }
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
/** ~10 МБ картинки в base64 (base64 раздувает размер в 4/3 раза). */
export const MAX_IMAGE_BASE64_LENGTH = 14_000_000;
export const MAX_EMBED_TEXT_LENGTH = 8_000;

export function isValidImagePayload(base64: unknown, mimeType: unknown): boolean {
  return (
    typeof base64 === 'string' &&
    base64.length > 0 &&
    base64.length <= MAX_IMAGE_BASE64_LENGTH &&
    (mimeType === undefined || (typeof mimeType === 'string' && ALLOWED_IMAGE_MIME_TYPES.has(mimeType)))
  );
}
