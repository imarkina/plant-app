/**
 * Подписанные ссылки на фото из приватного бакета живут ограниченное время, а
 * каждая новая ссылка — новый адрес, который браузер скачивает заново. Поэтому
 * переиспользуем выданную ссылку, пока до её истечения больше запаса.
 */
export const SIGNED_URL_TTL_SECONDS = 24 * 60 * 60;
/** Не отдаём ссылку, которой осталось жить меньше часа: страница может провисеть открытой. */
const REFRESH_MARGIN_MS = 60 * 60 * 1000;

type Entry = { url: string; expiresAt: number };

export class SignedUrlCache {
  private readonly entries = new Map<string, Entry>();

  get(path: string, now: number): string | undefined {
    const entry = this.entries.get(path);
    if (!entry || entry.expiresAt - now < REFRESH_MARGIN_MS) {
      return undefined;
    }
    return entry.url;
  }

  set(path: string, url: string, now: number, ttlSeconds: number = SIGNED_URL_TTL_SECONDS): void {
    this.entries.set(path, { url, expiresAt: now + ttlSeconds * 1000 });
  }

  delete(path: string): void {
    this.entries.delete(path);
  }
}
