import type { CareTask, CareTaskType } from '../models/care-tasks.model';
import { formatDue, getCareStatus, getNextDue } from '../models/care-tasks.helpers';
import { Droplet, FlaskConical, CloudRain, Camera, Minus, Plus } from 'lucide-react';
import type { ChangeEvent } from 'react';
import { pluralDays } from '../../../shared/helpers';

/** «раз в 3 дня», «раз в неделю» — чтобы число под задачей читалось как частота, а не срок. */
function formatFrequency(days: number): string {
  if (days === 1) return 'каждый день';
  if (days === 7) return 'раз в неделю';
  if (days === 14) return 'раз в 2 недели';
  if (days === 30) return 'раз в месяц';
  return `раз в ${days} ${pluralDays(days)}`;
}

const MIN_INTERVAL = 1;
const MAX_INTERVAL = 90;

type Props = {
  task: CareTask;
  onDone: () => void;
  onPhotoSelected: (task: CareTask, file: File) => void;
  /** Пользователь знает своё растение лучше модели: интервал можно поправить. */
  onIntervalChange: (intervalDays: number) => void;
};

const TASK_META: Record<CareTaskType, { label: string; Icon: typeof Droplet; iconClassName: string }> = {
  watering: { label: 'Полив', Icon: Droplet, iconClassName: 'text-info' },
  feeding: { label: 'Подкормка', Icon: FlaskConical, iconClassName: 'text-text-secondary' },
  misting: { label: 'Опрыскивание', Icon: CloudRain, iconClassName: 'text-text-secondary' },
  photo: { label: 'Сделать фото', Icon: Camera, iconClassName: 'text-brand-purple' },
};

export const CareTaskItem = ({ task, onDone, onPhotoSelected, onIntervalChange }: Props) => {
  const status = getCareStatus(task);
  const nextDue = getNextDue(task);
  const { label, Icon, iconClassName } = TASK_META[task.type];

  const dueClass = status === 'overdue' ? 'font-semibold text-warn' : 'text-text-muted';
  const stepButton =
    'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-surface-glass-border text-text-secondary disabled:cursor-default disabled:opacity-40';

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (file) {
      onPhotoSelected(task, file);
    }
  };

  return (
    <div className="rounded-2xl border border-surface-glass-border bg-bg-secondary p-3">
      <div className="flex items-center gap-3">
        <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl bg-bg-tertiary ${iconClassName}`}>
          <Icon size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-body-sm font-semibold text-text-primary">{label}</p>
          <p className={`mt-0.5 truncate text-caption ${dueClass}`}>
            {task.lastDoneAt === null ? 'Ещё не делали' : formatDue(nextDue)}
          </p>
        </div>
        {task.type === 'photo' ? (
          <label className="shrink-0 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-button text-text-inverse">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoChange}
              className="hidden"
            />
            Сделать фото
          </label>
        ) : (
          status !== 'ok' && (
            <button
              type="button"
              onClick={onDone}
              className="shrink-0 cursor-pointer rounded-xl bg-accent px-4 py-2.5 text-button text-text-inverse"
            >
              Сделано
            </button>
          )
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-surface-glass-border pt-2">
        <span className="text-caption text-text-muted">Частота</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Чаще"
            disabled={task.intervalDays <= MIN_INTERVAL}
            onClick={() => onIntervalChange(task.intervalDays - 1)}
            className={stepButton}
          >
            <Minus size={14} />
          </button>
          <span className="min-w-28 text-center text-body-sm text-text-secondary">
            {formatFrequency(task.intervalDays)}
          </span>
          <button
            type="button"
            aria-label="Реже"
            disabled={task.intervalDays >= MAX_INTERVAL}
            onClick={() => onIntervalChange(task.intervalDays + 1)}
            className={stepButton}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
