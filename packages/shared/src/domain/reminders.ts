import type { Fast } from './nutrition';

/** Recordatorios que programa el propio teléfono, sin servidor. Empiezan apagados. */
export type ReminderSettings = {
  /** Días de entreno: 0 domingo … 6 sábado. */
  workout: { on: boolean; days: number[]; minute: number };
  meal: { on: boolean; minute: number };
  water: { on: boolean };
  /** Al completar las horas de ayuno. */
  fast: { on: boolean };
};

export const defaultReminders: ReminderSettings = {
  workout: { on: false, days: [1, 3, 5], minute: 18 * 60 },
  meal: { on: false, minute: 20 * 60 + 30 },
  water: { on: false },
  fast: { on: false },
};

/** De día y repartidos: nadie quiere que el teléfono suene de noche por un vaso de agua. */
export const waterHours = [11, 14, 17, 20] as const;

type When =
  | { every: 'day'; hour: number; minute: number }
  | { every: 'week'; day: number; hour: number; minute: number }
  | { at: number };

export type PlannedReminder = {
  /** Fijo: programar otra vez reemplaza al anterior. */
  id: string;
  kind: keyof ReminderSettings;
  title: string;
  body: string;
  when: When;
};

/** Lo que hay que programar con estos ajustes. */
export function plannedReminders(
  { workout, meal, water, fast }: ReminderSettings,
  running: Fast | null,
  now: number,
): PlannedReminder[] {
  const planned: PlannedReminder[] = [];
  if (workout.on) {
    for (const day of [...new Set(workout.days)].sort()) {
      planned.push({
        id: `workout-${day}`,
        kind: 'workout',
        title: 'Hoy toca entrenar',
        body: 'Tu rutina te espera.',
        when: { every: 'week', day, ...clock(workout.minute) },
      });
    }
  }
  if (meal.on) {
    planned.push({
      id: 'meal',
      kind: 'meal',
      title: '¿Anotaste lo que comiste hoy?',
      body: 'Te toma menos de un minuto.',
      when: { every: 'day', ...clock(meal.minute) },
    });
  }
  if (water.on) {
    for (const hour of waterHours) {
      planned.push({
        id: `water-${hour}`,
        kind: 'water',
        title: 'Hora de un vaso de agua',
        body: 'Anótalo para ver cuánto te falta hoy.',
        when: { every: 'day', hour, minute: 0 },
      });
    }
  }
  if (fast.on && running) {
    const at = running.startedAt + running.hours * 3_600_000;
    if (at > now) {
      planned.push({
        id: 'fast',
        kind: 'fast',
        title: 'Completaste tu ayuno',
        body: `Fueron ${running.hours} horas. Ya puedes comer.`,
        when: { at },
      });
    }
  }
  return planned;
}

const DAY_MINUTES = 24 * 60;

/** Mueve la hora sin salirse del día: después de las 23:30 vienen las 00:00. */
export const shiftMinute = (minute: number, by: number): number =>
  (((minute + by) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;

const clock = (minute: number) => ({ hour: Math.floor(minute / 60), minute: minute % 60 });

/** "18:30". */
export const formatMinute = (minute: number): string => {
  const { hour, minute: rest } = clock(minute);
  return `${String(hour).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
};
