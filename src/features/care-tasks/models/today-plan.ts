import type { CareTask } from './care-tasks.model';
import { getNextDue } from './care-tasks.helpers';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
/** Час, на который ставится перенесённая задача, — утро, чтобы она попала в «Сегодня» следующего дня. */
const POSTPONE_HOUR = 9;
/** Не спрашиваем «давно не отмечали» раньше недели просрочки, даже при коротком интервале. */
const STALE_MIN_OVERDUE_DAYS = 7;
const WEEK_DAYS = 7;

export interface StaleTask {
  task: CareTask;
  overdueDays: number;
}

export interface TodayPlan {
  /** Задачи на сегодня по растениям, в порядке plantIds. Без «давно не отмеченных». */
  dueByPlant: Array<{ plantId: string; tasks: CareTask[] }>;
  /** Задачи, просроченные так давно, что «просрочено на 71 день» уже ничего не значит: о них спрашиваем. */
  stale: StaleTask[];
  /** Сколько дел приходится на каждый из следующих 7 дней (начиная с завтра). */
  week: Array<{ date: number; count: number }>;
}

export function startOfDay(ts: number): number {
  const date = new Date(ts);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function addDays(ts: number, days: number): number {
  const date = new Date(ts);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

export function isDueToday(task: CareTask, now: number): boolean {
  // Для ни разу не выполненной задачи getNextDue возвращает Date.now(), а не переданный now.
  if (task.lastDoneAt === null) {
    return true;
  }
  return getNextDue(task) < addDays(startOfDay(now), 1);
}

export function getOverdueDays(task: CareTask, now: number): number {
  if (task.lastDoneAt === null) {
    return 0;
  }
  return Math.max(0, Math.floor((startOfDay(now) - startOfDay(getNextDue(task))) / MS_PER_DAY));
}

/**
 * Пропустили больше двух циклов подряд (и не меньше недели) — значит, расписание
 * разошлось с реальностью. Задача ни разу не выполнялась (lastDoneAt = null) сюда не
 * попадает: для неё «просрочки» нет, она просто стоит в плане на сегодня. Фото-задачи
 * тоже не попадают — см. комментарий внутри.
 */
export function isStale(task: CareTask, now: number): boolean {
  // Фото нельзя «отметить без снимка», а за пропущенные фото уже отвечает
  // shouldApplyPhotoBackoff (реже напоминает), — два механизма на один сигнал не нужны.
  if (task.type === 'photo') {
    return false;
  }
  const overdue = getOverdueDays(task, now);
  return overdue > Math.max(task.intervalDays * 2, STALE_MIN_OVERDUE_DAYS);
}

export function buildTodayPlan(
  plantIds: string[],
  tasksByPlantId: Map<string, CareTask[]>,
  now: number,
): TodayPlan {
  const dueByPlant: TodayPlan['dueByPlant'] = [];
  const stale: StaleTask[] = [];
  const tomorrow = addDays(startOfDay(now), 1);
  const week = Array.from({ length: WEEK_DAYS }, (_, i) => ({ date: addDays(tomorrow, i), count: 0 }));
  const weekEnd = addDays(tomorrow, WEEK_DAYS);

  for (const plantId of plantIds) {
    const due: CareTask[] = [];

    for (const task of tasksByPlantId.get(plantId) ?? []) {
      if (isStale(task, now)) {
        stale.push({ task, overdueDays: getOverdueDays(task, now) });
      } else if (isDueToday(task, now)) {
        due.push(task);
      }

      // Неделя вперёд: считаем, что сегодняшние дела будут сделаны сегодня,
      // и раскладываем следующие повторы по дням.
      const interval = Math.max(1, task.intervalDays);
      let next = isDueToday(task, now) || isStale(task, now) ? addDays(startOfDay(now), interval) : getNextDue(task);
      while (next < weekEnd) {
        const index = Math.floor((startOfDay(next) - tomorrow) / MS_PER_DAY);
        if (index >= 0 && index < WEEK_DAYS) {
          week[index].count += 1;
        }
        next = addDays(next, interval);
      }
    }

    if (due.length > 0) {
      dueByPlant.push({ plantId, tasks: due });
    }
  }

  stale.sort((a, b) => b.overdueDays - a.overdueDays);
  return { dueByPlant, stale, week };
}

/**
 * «Отложить на завтра» без новой колонки в БД: сдвигаем расписание так, чтобы
 * следующий срок пришёлся на завтрашнее утро. care_tasks — это расписание, а не
 * история (история — plant_care_logs), поэтому сдвиг last_done_at историю не портит.
 */
export function postponeToTomorrow(task: CareTask, now: number): CareTask {
  const tomorrowMorning = addDays(startOfDay(now), 1) + POSTPONE_HOUR * 60 * 60 * 1000;
  return { ...task, lastDoneAt: addDays(tomorrowMorning, -task.intervalDays) };
}
