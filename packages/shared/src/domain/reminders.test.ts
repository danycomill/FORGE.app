import { defaultReminders, formatMinute, plannedReminders, shiftMinute } from './reminders';

const now = Date.UTC(2026, 11, 30, 12);
const hour = 3_600_000;

describe('plannedReminders', () => {
  it('no programa nada hasta que se prende', () => {
    expect(plannedReminders(defaultReminders, { startedAt: now, hours: 16 }, now)).toEqual([]);
  });

  it('programa un aviso por día de entreno, sin repetir', () => {
    const settings = {
      ...defaultReminders,
      workout: { on: true, days: [5, 1, 1], minute: 18 * 60 + 30 },
    };
    expect(plannedReminders(settings, null, now).map(({ id, when }) => [id, when])).toEqual([
      ['workout-1', { every: 'week', day: 1, hour: 18, minute: 30 }],
      ['workout-5', { every: 'week', day: 5, hour: 18, minute: 30 }],
    ]);
  });

  it('avisa el fin del ayuno solo si todavía no pasó', () => {
    const settings = { ...defaultReminders, fast: { on: true } };
    const planned = plannedReminders(settings, { startedAt: now - 2 * hour, hours: 16 }, now);
    expect(planned.map(({ when }) => when)).toEqual([{ at: now + 14 * hour }]);
    expect(plannedReminders(settings, { startedAt: now - 17 * hour, hours: 16 }, now)).toEqual([]);
    expect(plannedReminders(settings, null, now)).toEqual([]);
  });

  it('da ids distintos a todos los avisos', () => {
    const settings = {
      workout: { on: true, days: [0, 1, 2, 3, 4, 5, 6], minute: 0 },
      meal: { on: true, minute: 0 },
      water: { on: true },
      fast: { on: true },
    };
    const ids = plannedReminders(settings, { startedAt: now, hours: 12 }, now).map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('la hora de un recordatorio', () => {
  it('da la vuelta a la medianoche', () => {
    expect(formatMinute(shiftMinute(23 * 60 + 30, 30))).toBe('00:00');
    expect(formatMinute(shiftMinute(0, -30))).toBe('23:30');
  });
});
