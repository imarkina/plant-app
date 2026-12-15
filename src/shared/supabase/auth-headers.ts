import { supabase } from './client';

/**
 * Заголовок с токеном текущей сессии для своих /api/*-функций: без него они
 * отвечают 401 (см. src/server/authorize-request.ts).
 */
export async function authHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
