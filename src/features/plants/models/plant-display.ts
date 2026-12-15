import { DEFAULT_PLANT_NAME, type Plant } from './plant.types';
import { healthStatusToBucket, type HealthBucket } from './report-status.mappers';

/**
 * Одно имя растения на всех экранах: то, что задал пользователь (plants.name).
 * Раньше экраны брали commonName из последнего AI-анализа, поэтому в заголовке было
 * «Адиантум», а в настройках — «Калатея инвалид». commonName — только запасной
 * вариант, пока у растения дефолтное имя.
 */
/** Имя файла фото («IMG_2041.jpg», «photo_2026-08-08_21-45-48.jpg») — не имя, которое дал человек. */
const FILE_NAME_RE = /\.(jpe?g|png|heic|heif|webp|gif)$/i;

export function plantDisplayName(plant: Plant): string {
  const name = plant.name.trim();
  if (name && name !== DEFAULT_PLANT_NAME && !FILE_NAME_RE.test(name)) {
    return name;
  }
  return plant.photos[0]?.analysis?.identification.commonName ?? (name || DEFAULT_PLANT_NAME);
}

/** Вид мелким шрифтом под именем: латынь из анализа, иначе пользовательское название вида. */
export function plantSpeciesLabel(plant: Plant): string | null {
  const identification = plant.photos.find((photo) => photo.analysis)?.analysis?.identification;
  return identification?.botanicalName ?? plant.customSpeciesName ?? null;
}

export function plantHealthBucket(plant: Plant): HealthBucket | null {
  const status = plant.photos.find((photo) => photo.analysis)?.analysis?.health.status;
  return status ? healthStatusToBucket(status) : null;
}
