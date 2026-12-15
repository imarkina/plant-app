import { describe, expect, it } from 'vitest';
import type { CareTask } from './care-tasks.model';
import { getNextDue } from './care-tasks.helpers';
import { buildTodayPlan, isDueToday, isStale, postponeToTomorrow, startOfDay } from './today-plan';

const DAY = 24 * 60 * 60 * 1000;
// Вторник, 15 декабря 2026, 18:00 по локальному времени.
const NOW = new Date(2026, 11, 15, 18, 0).getTime();

const task = (overrides: Partial<CareTask>): CareTask => ({
  id: 't1',
  plantId: 'p1',
  type: 'watering',
  intervalDays: 3,
  lastDoneAt: NOW - 3 * DAY,
  ...overrides,
});

describe('isDueToday', () => {
  it('включает задачу со сроком сегодня позже текущего часа', () => {
    expect(isDueToday(task({ lastDoneAt: NOW - 3 * DAY + 3 * 60 * 60 * 1000 }), NOW)).toBe(true);
  });

  it('не включает задачу со сроком завтра', () => {
    expect(isDueToday(task({ lastDoneAt: NOW - DAY }), NOW)).toBe(false);
  });

  it('включает задачу, которую ни разу не делали', () => {
    expect(isDueToday(task({ lastDoneAt: null }), NOW)).toBe(true);
  });
});

describe('isStale', () => {
  it('не считает давней небольшую просрочку', () => {
    expect(isStale(task({ lastDoneAt: NOW - 8 * DAY }), NOW)).toBe(false);
  });

  it('считает давней просрочку больше двух интервалов и больше недели', () => {
    expect(isStale(task({ lastDoneAt: NOW - 27 * DAY }), NOW)).toBe(true);
  });

  it('для длинного интервала ждёт два цикла', () => {
    expect(isStale(task({ intervalDays: 21, lastDoneAt: NOW - 40 * DAY }), NOW)).toBe(false);
    expect(isStale(task({ intervalDays: 21, lastDoneAt: NOW - 70 * DAY }), NOW)).toBe(true);
  });

  it('не считает давней задачу на фото: её нельзя отметить без снимка', () => {
    expect(isStale(task({ type: 'photo', intervalDays: 7, lastDoneAt: NOW - 30 * DAY }), NOW)).toBe(false);
  });

  it('не считает давней задачу без единого выполнения', () => {
    expect(isStale(task({ lastDoneAt: null }), NOW)).toBe(false);
  });
});

describe('buildTodayPlan', () => {
  it('раскладывает задачи на сегодняшние и давние, сохраняя порядок растений', () => {
    const tasks = new Map<string, CareTask[]>([
      ['p1', [task({ id: 'a', lastDoneAt: NOW - 3 * DAY }), task({ id: 'b', type: 'feeding', intervalDays: 14, lastDoneAt: NOW - 90 * DAY })]],
      ['p2', [task({ id: 'c', plantId: 'p2', lastDoneAt: NOW - DAY })]],
      ['p0', [task({ id: 'd', plantId: 'p0', lastDoneAt: null })]],
    ]);

    const plan = buildTodayPlan(['p0', 'p1', 'p2'], tasks, NOW);

    expect(plan.dueByPlant.map((g) => [g.plantId, g.tasks.map((t) => t.id)])).toEqual([
      ['p0', ['d']],
      ['p1', ['a']],
    ]);
    expect(plan.stale.map((s) => s.task.id)).toEqual(['b']);
  });

  it('считает дела на неделю вперёд, начиная с завтра', () => {
    const tasks = new Map<string, CareTask[]>([['p1', [task({ intervalDays: 3, lastDoneAt: NOW - 3 * DAY })]]]);

    const plan = buildTodayPlan(['p1'], tasks, NOW);

    // Сегодня полили → следующие поливы через 3 и 6 дней.
    expect(plan.week.map((d) => d.count)).toEqual([0, 0, 1, 0, 0, 1, 0]);
    expect(plan.week[0].date).toBe(startOfDay(NOW) + DAY);
  });
});

describe('postponeToTomorrow', () => {
  it('переносит срок на завтрашнее утро и не трогает интервал', () => {
    const moved = postponeToTomorrow(task({ intervalDays: 5, lastDoneAt: NOW - 30 * DAY }), NOW);

    expect(moved.intervalDays).toBe(5);
    expect(startOfDay(getNextDue(moved))).toBe(startOfDay(NOW) + DAY);
    expect(isDueToday(moved, NOW)).toBe(false);
    expect(isDueToday(moved, NOW + DAY)).toBe(true);
  });
});
