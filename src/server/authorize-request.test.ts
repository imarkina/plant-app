import { describe, expect, it, vi } from 'vitest';
import { authorizeRequest, isValidImagePayload, safeEqual, type AuthEnv } from './authorize-request';

const env: AuthEnv = { supabaseUrl: 'https://ref.supabase.co', supabaseAnonKey: 'anon', proxySecret: 's3cret' };
const request = (headers: Record<string, string>) => new Request('https://app/api/embed', { method: 'POST', headers });

describe('authorizeRequest', () => {
  it('пускает свой сервер по X-Proxy-Secret без похода в Supabase', async () => {
    const fetchImpl = vi.fn<typeof fetch>();
    expect(await authorizeRequest(request({ 'X-Proxy-Secret': 's3cret' }), env, fetchImpl)).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('не пускает с неверным секретом и без токена', async () => {
    const result = await authorizeRequest(request({ 'X-Proxy-Secret': 'wrong' }), env, vi.fn<typeof fetch>());
    expect(result?.status).toBe(401);
  });

  it('пускает пользователя, если Supabase подтвердил токен', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
    expect(await authorizeRequest(request({ Authorization: 'Bearer user-token' }), env, fetchImpl)).toBeNull();
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url instanceof URL ? url.href : url).toBe('https://ref.supabase.co/auth/v1/user');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer user-token');
  });

  it('не пускает с просроченным или чужим токеном', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 401 }));
    const result = await authorizeRequest(request({ Authorization: 'Bearer bad' }), env, fetchImpl);
    expect(result?.status).toBe(401);
  });

  it('не пускает, если секрет на сервере не задан, даже с пустым заголовком', async () => {
    const result = await authorizeRequest(request({ 'X-Proxy-Secret': '' }), { ...env, proxySecret: undefined });
    expect(result?.status).toBe(401);
  });
});

describe('safeEqual', () => {
  it('сравнивает строки', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('isValidImagePayload', () => {
  it('принимает картинку разрешённого типа и отвергает остальное', () => {
    expect(isValidImagePayload('aGVsbG8=', 'image/jpeg')).toBe(true);
    expect(isValidImagePayload('aGVsbG8=', 'application/pdf')).toBe(false);
    expect(isValidImagePayload('', 'image/jpeg')).toBe(false);
    expect(isValidImagePayload(42, 'image/jpeg')).toBe(false);
  });
});
