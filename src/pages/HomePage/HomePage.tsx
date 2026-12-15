import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Camera, ChevronRight, Leaf } from 'lucide-react';
import { useAuthContext } from '../../features/auth';
import {
  PhotoActionSheet,
  plantDisplayName,
  plantHealthBucket,
  usePlantsContext,
  type Plant,
} from '../../features/plants';
import {
  buildTodayPlan,
  useCareTasksForPlants,
  type CareTask,
  type CareTaskType,
} from '../../features/care-tasks';
import { deriveDisplayName, pluralDays, pluralizeRu } from '../../shared/helpers';
import { Header } from '../../shared/ui/components/Header/Header';
import { Toast } from '../../shared/ui/components/Toast/Toast';
import { useToast } from '../../shared/ui/hooks/useToast';
import { Skeleton } from '../../shared/ui/components/Skeleton/Skeleton';

const TASK_VERB: Record<CareTaskType, string> = {
  watering: 'Полить',
  misting: 'Опрыснуть',
  feeding: 'Подкормить',
  photo: 'Сфотографировать',
};

const TASK_NOUN: Record<CareTaskType, string> = {
  watering: 'полив',
  misting: 'опрыскивание',
  feeding: 'подкормку',
  photo: 'фото',
};

/** Когда «давних» задач больше этого, показываем одну сводную карточку вместо стены вопросов. */
const STALE_SUMMARY_FROM = 3;

function formatTodayDate(now: number): string {
  const raw = new Date(now).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

const PlantThumb = ({ plant }: { plant: Plant }) => {
  const url = plant.photos.find((photo) => photo.imageUrl)?.imageUrl;
  return (
    <span className="flex size-13 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-accent-glow text-accent">
      {url ? <img src={url} alt="" className="size-full object-cover" /> : <Leaf size={22} />}
    </span>
  );
};

/** Обёртка над Date.now() вне тела компонента — правило react-hooks/purity. */
function getNow(): number {
  return Date.now();
}

export const HomePage = () => {
  const { user } = useAuthContext();
  const { plants, loading } = usePlantsContext();
  const plantIds = useMemo(() => plants.map((plant) => plant.id), [plants]);
  const { tasksByPlantId, loading: tasksLoading, markDone, postpone, applyPhotoBackoff } =
    useCareTasksForPlants(plantIds);
  const { message: toast, type: toastType, showToast } = useToast();
  const [photoFor, setPhotoFor] = useState<string | null>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [showAllStale, setShowAllStale] = useState(false);
  const backoffChecked = useRef(false);
  // Время фиксируем при монтировании: иначе useMemo плана пересчитывался бы на каждый рендер.
  const [now] = useState(getNow);

  useEffect(() => {
    if (backoffChecked.current || tasksLoading || tasksByPlantId.size === 0) {
      return;
    }
    backoffChecked.current = true;
    void applyPhotoBackoff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasksLoading, tasksByPlantId]);

  const plan = useMemo(() => buildTodayPlan(plantIds, tasksByPlantId, now), [plantIds, tasksByPlantId, now]);
  const plantById = useMemo(() => new Map(plants.map((plant) => [plant.id, plant])), [plants]);
  const sickPlants = plants.filter((plant) => plantHealthBucket(plant) === 'sick');

  const displayName = deriveDisplayName(user?.email ?? null);
  const avatar = (
    <Link
      to="/profile"
      aria-label="Профиль"
      className="flex size-11 items-center justify-center rounded-full bg-accent-glow text-body font-bold text-accent desktop:hidden"
    >
      {initials(displayName)}
    </Link>
  );

  const openPhoto = (plantId: string | null) => {
    setPhotoFor(plantId);
    setPhotoOpen(true);
  };

  const photoSheet = (
    <PhotoActionSheet open={photoOpen} plantId={photoFor ?? undefined} onClose={() => setPhotoOpen(false)} />
  );

  if (loading || tasksLoading) {
    return (
      <>
        <Header title="Сегодня" subtitle={formatTodayDate(now)} action={avatar} />
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      </>
    );
  }

  if (plants.length === 0) {
    return (
      <>
        <Header title="Сегодня" subtitle={formatTodayDate(now)} action={avatar} />
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-surface-glass-border bg-bg-secondary px-6 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-accent-glow text-accent">
            <Leaf size={26} />
          </span>
          <h2 className="text-h3 text-text-primary">Добавьте первое растение</h2>
          <p className="max-w-xs text-body-sm text-text-muted">
            Сфотографируйте его — определим вид, проверим здоровье и составим график полива.
          </p>
          <button
            type="button"
            onClick={() => openPhoto(null)}
            className="mt-2 flex cursor-pointer items-center gap-2 rounded-xl bg-accent px-5 py-3 text-body font-semibold text-text-inverse"
          >
            <Camera size={18} /> Сфотографировать
          </button>
        </div>
        {photoSheet}
      </>
    );
  }

  const dueCount = plan.dueByPlant.reduce((sum, group) => sum + group.tasks.length, 0) + plan.stale.length;
  const statusParts = [
    dueCount > 0 ? `Сегодня ${dueCount} ${pluralizeRu(dueCount, 'дело', 'дела', 'дел')}` : 'На сегодня всё сделано',
  ];
  if (sickPlants.length === 1) {
    statusParts.push(`помощь нужна: ${plantDisplayName(sickPlants[0])}`);
  } else if (sickPlants.length > 1) {
    statusParts.push(`${sickPlants.length} ${pluralizeRu(sickPlants.length, 'растению', 'растениям', 'растениям')} нужна помощь`);
  }

  const staleSummary = plan.stale.length >= STALE_SUMMARY_FROM && !showAllStale;
  const visibleStale = staleSummary ? [] : plan.stale;

  const restartStale = async () => {
    for (const { task } of plan.stale) {
      await markDone(task.id);
    }
    showToast('График начат заново с сегодняшнего дня');
  };
  const nextDay = plan.week.find((day) => day.count > 0);

  const markGroupDone = async (plant: Plant, tasks: CareTask[]) => {
    for (const task of tasks) {
      await markDone(task.id);
    }
    showToast(`${plantDisplayName(plant)}: отмечено`);
  };

  return (
    <>
      <Header title="Сегодня" subtitle={formatTodayDate(now)} action={avatar} />
      <p className="-mt-2 mb-4 text-body text-text-secondary">{statusParts.join(' · ')}</p>

      <div className="flex flex-col gap-3 desktop:grid desktop:grid-cols-2 desktop:items-start desktop:gap-6">
        <div className="flex flex-col gap-3">
          {sickPlants.map((plant) => {
            const diagnosis = plant.photos.find((photo) => photo.analysis)?.analysis?.health.diagnosis;
            return (
              <Link
                key={plant.id}
                to={`/plant/${plant.id}`}
                className="flex items-center gap-3 rounded-2xl border border-danger/25 bg-danger-soft p-4"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                  <AlertTriangle size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold text-text-primary">
                    {plantDisplayName(plant)}: нужна помощь
                  </span>
                  {diagnosis && <span className="line-clamp-2 block text-body-sm text-text-secondary">{diagnosis}</span>}
                </span>
                <ChevronRight size={18} className="shrink-0 text-text-muted" />
              </Link>
            );
          })}

          {visibleStale.map(({ task, overdueDays }) => {
            const plant = plantById.get(task.plantId);
            if (!plant) {
              return null;
            }
            return (
              <div key={task.id} className="flex flex-col gap-2.5 rounded-2xl border border-surface-glass-border bg-bg-secondary p-4">
                <p className="text-body-sm font-semibold text-warn">Давно не отмечали</p>
                <p className="text-body text-text-primary">
                  {TASK_NOUN[task.type][0].toUpperCase() + TASK_NOUN[task.type].slice(1)} «{plantDisplayName(plant)}» не
                  отмечали {overdueDays} {pluralDays(overdueDays)}. Уже сделали?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void markDone(task.id).then(() => showToast('Отмечено'))}
                    className="h-11 cursor-pointer rounded-xl bg-accent px-4 text-button text-text-inverse"
                  >
                    Да, сделано
                  </button>
                  <button
                    type="button"
                    onClick={() => void postpone([task.id]).then(() => showToast('Напомним завтра'))}
                    className="h-11 cursor-pointer rounded-xl border border-surface-glass-border bg-bg-secondary px-4 text-button text-text-primary"
                  >
                    Напомнить завтра
                  </button>
                </div>
              </div>
            );
          })}
          {staleSummary && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-surface-glass-border bg-bg-secondary p-4">
              <p className="text-body-sm font-semibold text-warn">Давно не отмечали</p>
              <p className="text-body text-text-primary">
                {plan.stale.length} {pluralizeRu(plan.stale.length, 'дело', 'дела', 'дел')} не отмечали больше двух
                циклов подряд. Похоже, график разошёлся с тем, как вы ухаживаете на самом деле.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void restartStale()}
                  className="h-11 cursor-pointer rounded-xl bg-accent px-4 text-button text-text-inverse"
                >
                  Начать отсчёт с сегодня
                </button>
                <button
                  type="button"
                  onClick={() => setShowAllStale(true)}
                  className="h-11 cursor-pointer rounded-xl border border-surface-glass-border bg-bg-secondary px-4 text-button text-text-primary"
                >
                  Разобрать по одному
                </button>
              </div>
            </div>
          )}

          {plan.dueByPlant.map(({ plantId, tasks }) => {
            const plant = plantById.get(plantId);
            if (!plant) {
              return null;
            }
            const careTasks = tasks.filter((task) => task.type !== 'photo');
            const photoTask = tasks.find((task) => task.type === 'photo');
            return (
              <div key={plantId} className="flex items-center gap-3 rounded-2xl border border-surface-glass-border bg-bg-secondary p-3">
                <Link to={`/plant/${plantId}`} aria-label={`Открыть «${plantDisplayName(plant)}»`}>
                  <PlantThumb plant={plant} />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-body font-semibold text-text-primary">{plantDisplayName(plant)}</p>
                  <p className="text-body-sm text-text-muted">{tasks.map((task) => TASK_VERB[task.type]).join(' · ')}</p>
                  <button
                    type="button"
                    onClick={() => void postpone(tasks.map((task) => task.id)).then(() => showToast('Перенесли на завтра'))}
                    className="cursor-pointer pt-1 text-body-sm font-semibold text-accent"
                  >
                    Отложить на завтра
                  </button>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  {careTasks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void markGroupDone(plant, careTasks)}
                      className="h-11 cursor-pointer rounded-xl bg-accent px-4 text-button text-text-inverse"
                    >
                      Сделано
                    </button>
                  )}
                  {photoTask && (
                    <button
                      type="button"
                      onClick={() => openPhoto(plantId)}
                      className="h-11 cursor-pointer rounded-xl border border-surface-glass-border bg-bg-secondary px-4 text-button text-text-primary"
                    >
                      Снять фото
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {dueCount === 0 && (
            <div className="rounded-2xl bg-accent-glow p-5 text-center">
              <p className="text-h4 text-accent">На сегодня всё</p>
              {nextDay && (
                <p className="mt-1 text-body-sm text-text-secondary">
                  Следующие дела —{' '}
                  {new Date(nextDay.date).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}.
                </p>
              )}
            </div>
          )}
        </div>

        <section aria-labelledby="week-title">
          <h2 id="week-title" className="mb-2 text-h4 text-text-primary">
            Неделя вперёд
          </h2>
          <div className="grid grid-cols-7 gap-1.5">
            {plan.week.map((day) => {
              const date = new Date(day.date);
              return (
                <div key={day.date} className="rounded-xl border border-surface-glass-border bg-bg-secondary py-2 text-center">
                  <p className="text-caption text-text-muted">
                    {date.toLocaleDateString('ru-RU', { weekday: 'short' })}
                  </p>
                  <p className="text-body font-semibold text-text-primary">{date.getDate()}</p>
                  <p className={`text-caption ${day.count > 0 ? 'text-accent' : 'text-text-muted'}`}>
                    {day.count > 0 ? day.count : '—'}
                  </p>
                </div>
              );
            })}
          </div>
          <Link to="/calendar" className="mt-2 inline-block py-1 text-body-sm font-semibold text-accent">
            Календарь на месяц
          </Link>
        </section>
      </div>

      {photoSheet}
      <Toast message={toast} type={toastType} />
    </>
  );
};
