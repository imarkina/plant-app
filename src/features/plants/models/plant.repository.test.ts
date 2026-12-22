import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createSignedUrls, select } = vi.hoisted(() => ({
  createSignedUrls: vi.fn(),
  select: vi.fn(),
}));

vi.mock('../../../shared/supabase/client', () => ({
  supabase: {
    from: () => ({ select }),
    storage: { from: () => ({ createSignedUrls }) },
  },
}));

import { plantsRepository } from './plant.repository';

const PLANT_ROW = {
  id: 'plant-1',
  name: 'Хойя',
  photos: [
    {
      id: 'photo-1',
      plant_id: 'plant-1',
      image_url: 'plant-1/photo-1.jpg',
      created_at: '2026-12-15T10:00:00Z',
      photo_type: 'growth',
      analysis: null,
    },
  ],
};

describe('plantsRepository.getAll', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    select.mockResolvedValue({ data: [PLANT_ROW], error: null });
  });

  it('возвращает растения без картинок, если ссылки не подписались', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    createSignedUrls.mockResolvedValue({ data: null, error: new Error('storage is down') });

    const plants = await plantsRepository.getAll();

    expect(plants.map((plant) => plant.name)).toEqual(['Хойя']);
    expect(plants[0].photos[0].imageUrl).toBeUndefined();
    expect(consoleError).toHaveBeenCalled();
  });

  it('подставляет подписанную ссылку, когда Storage её выдал', async () => {
    createSignedUrls.mockResolvedValue({
      data: [{ path: 'plant-1/photo-1.jpg', signedUrl: 'https://signed', error: null }],
      error: null,
    });

    const plants = await plantsRepository.getAll();

    expect(plants[0].photos[0].imageUrl).toBe('https://signed');
  });
});
