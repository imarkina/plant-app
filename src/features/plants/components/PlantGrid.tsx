import { Leaf } from 'lucide-react';
import type { Plant } from '../models/plant.types';
import { getCareStatus, getNextDue, formatDue, type CareTask } from '../../care-tasks';
import { plantDisplayName, plantHealthBucket } from '../models/plant-display';

type Props = {
  plants: Plant[];
  locationNameById: Map<string, string>;
  careTasksByPlantId: Map<string, CareTask[]>;
  onSelect: (plantId: string) => void;
};

type CardStatus = { text: string; tone: 'danger' | 'warn' | 'ok' | 'muted' };

const TONE_CLASS: Record<CardStatus['tone'], string> = {
  danger: 'bg-danger-soft text-danger',
  warn: 'bg-warn-soft text-warn',
  ok: 'bg-accent-glow text-accent',
  muted: 'bg-bg-tertiary text-text-muted',
};

/**
 * Одна строка статуса на карточку вместо точки здоровья, бейджа полива, значка
 * фото и «Просрочен полив» одновременно. Приоритет: здоровье → полив → график.
 */
function cardStatus(plant: Plant, tasks: CareTask[]): CardStatus {
  const health = plantHealthBucket(plant);
  if (health === 'sick') {
    return { text: 'Нужна помощь', tone: 'danger' };
  }

  const watering = tasks.find((task) => task.type === 'watering');
  if (watering && getCareStatus(watering) === 'overdue') {
    return { text: 'Пора полить', tone: 'warn' };
  }
  if (health === 'warning') {
    return { text: 'Стоит присмотреться', tone: 'warn' };
  }
  if (watering) {
    return { text: `Полив ${formatDue(getNextDue(watering)).toLowerCase()}`, tone: 'ok' };
  }
  return { text: 'Нет графика ухода', tone: 'muted' };
}

export const PlantGrid = ({ plants, locationNameById, careTasksByPlantId, onSelect }: Props) => {
  if (plants.length === 0) {
    return <p className="mt-6 text-body-sm text-text-muted">Ничего не нашлось.</p>;
  }

  return (
    <div className="mt-4 grid grid-cols-2 gap-3 tablet:grid-cols-3 tablet:gap-4 wide:grid-cols-4">
      {plants.map((plant) => {
        const imageUrl = plant.photos.find((photo) => photo.imageUrl)?.imageUrl;
        const name = plantDisplayName(plant);
        const roomName = plant.locationId ? locationNameById.get(plant.locationId) : undefined;
        const status = cardStatus(plant, careTasksByPlantId.get(plant.id) ?? []);

        return (
          <button
            key={plant.id}
            type="button"
            onClick={() => onSelect(plant.id)}
            className="block w-full cursor-pointer overflow-hidden rounded-2xl border border-surface-glass-border bg-bg-secondary text-left transition-transform duration-100 active:scale-[0.98]"
          >
            <div className="relative flex aspect-square items-center justify-center overflow-hidden bg-accent-glow text-accent">
              {imageUrl ? (
                <img src={imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
              ) : (
                <Leaf size={32} />
              )}
            </div>
            <div className="p-3">
              <p className="truncate text-body font-semibold text-text-primary">{name}</p>
              {roomName && <p className="truncate text-caption text-text-muted">{roomName}</p>}
              <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-caption font-semibold ${TONE_CLASS[status.tone]}`}>
                {status.text}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
};
