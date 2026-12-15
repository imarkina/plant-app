import { describe, expect, it } from 'vitest';
import { DEFAULT_PLANT_NAME, EMPTY_PLANT_PROFILE, type Plant } from './plant.types';
import type { PlantReport } from './plant-report.types';
import { plantDisplayName } from './plant-display';

const withAnalysis = (name: string, commonName: string): Plant => ({
  id: 'p',
  name,
  ...EMPTY_PLANT_PROFILE,
  photos: [
    {
      id: 'ph',
      createdAt: 0,
      type: 'growth',
      analysis: { identification: { commonName, botanicalName: 'Adiantum', confidencePercent: 90 } } as PlantReport,
    },
  ],
});

describe('plantDisplayName', () => {
  it('показывает имя, которое задал пользователь, а не вид из анализа', () => {
    expect(plantDisplayName(withAnalysis('Калатея инвалид', 'Адиантум'))).toBe('Калатея инвалид');
  });

  it('берёт вид из анализа, пока имя дефолтное', () => {
    expect(plantDisplayName(withAnalysis(DEFAULT_PLANT_NAME, 'Адиантум'))).toBe('Адиантум');
  });

  it('не показывает имя файла фото как имя растения', () => {
    expect(plantDisplayName(withAnalysis('photo_2026-08-08_21-45-48.jpg', 'Монстера'))).toBe('Монстера');
    expect(plantDisplayName(withAnalysis('1000083296.JPG', 'Хойя'))).toBe('Хойя');
  });
});
