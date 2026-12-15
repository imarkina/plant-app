import { describe, expect, it } from 'vitest';
import { SignedUrlCache } from './signed-url-cache';

const HOUR = 60 * 60 * 1000;

describe('SignedUrlCache', () => {
  it('отдаёт ссылку, пока до истечения больше часа', () => {
    const cache = new SignedUrlCache();
    cache.set('p/1.jpg', 'https://signed/1', 0, 3 * 60 * 60);

    expect(cache.get('p/1.jpg', HOUR)).toBe('https://signed/1');
    expect(cache.get('p/1.jpg', 2 * HOUR + 1)).toBeUndefined();
  });

  it('забывает удалённый путь', () => {
    const cache = new SignedUrlCache();
    cache.set('p/1.jpg', 'https://signed/1', 0);
    cache.delete('p/1.jpg');

    expect(cache.get('p/1.jpg', 0)).toBeUndefined();
  });
});
