import type { Exercise, TrackingType } from '../contracts/exercises';
import type { WorkoutSet } from '../contracts/workouts';
import { fitExercises, summarizeExercises, workTotal } from './share';

const exercise = (id: string, trackingType: TrackingType): Exercise => ({
  id,
  slug: id,
  name: id,
  muscleGroup: 'chest',
  equipment: 'barbell',
  trackingType,
  poseSupported: false,
});

let order = 0;
const set = (exerciseId: string, values: Partial<WorkoutSet>): WorkoutSet => ({
  clientId: `${exerciseId}-${order}`,
  exerciseId,
  order: order++,
  weightKg: null,
  reps: null,
  durationSec: null,
  isPR: false,
  completedAt: '2026-12-23T12:00:00.000Z',
  ...values,
});

const bench = exercise('banca', 'weight_reps');
const dips = exercise('fondos', 'reps');
const plank = exercise('plancha', 'time');

describe('workTotal', () => {
  it('son los kilos si hubo peso, también el que se suma en un ejercicio de repeticiones', () => {
    const sets = [set('banca', { weightKg: 82.5, reps: 6 }), set('fondos', { reps: 10 })];
    expect(workTotal(sets)).toEqual({ unit: 'kg', value: 495 });
    expect(workTotal([set('fondos', { weightKg: 10, reps: 12 })])).toEqual({
      unit: 'kg',
      value: 120,
    });
  });

  it('sin peso son las repeticiones y, si todo fue por tiempo, los segundos', () => {
    const plankSet = set('plancha', { durationSec: 60 });
    expect(workTotal([set('fondos', { reps: 10 }), plankSet])).toEqual({ unit: 'reps', value: 10 });
    expect(workTotal([plankSet, plankSet])).toEqual({ unit: 'seconds', value: 120 });
  });
});

describe('summarizeExercises', () => {
  const best = (tracked: Exercise, sets: WorkoutSet[]) =>
    summarizeExercises({ sets, exercises: [tracked] })[0]?.best;

  it('arma un renglón por ejercicio, en el orden del entreno', () => {
    const rows = summarizeExercises({
      // Como los manda la API: los ejercicios pueden venir en otro orden.
      exercises: [dips, bench],
      sets: [
        set('banca', { weightKg: 80, reps: 8 }),
        set('fondos', { reps: 12 }),
        set('banca', { weightKg: 80, reps: 6 }),
      ],
    });
    expect(rows).toMatchObject([
      { exerciseId: 'banca', setsCount: 2, total: { unit: 'kg', value: 1120 } },
      { exerciseId: 'fondos', setsCount: 1, total: { unit: 'reps', value: 12 } },
    ]);
  });

  it('la mejor serie es la más pesada y, con el mismo peso, la de más repeticiones', () => {
    const top = set('banca', { weightKg: 85, reps: 5 });
    const sets = [
      set('banca', { weightKg: 85, reps: 3 }),
      top,
      set('banca', { weightKg: 60, reps: 12 }),
    ];
    expect(best(bench, sets)).toBe(top);
  });

  it('si hubo récord muestra esa serie, aunque otra sea más pesada', () => {
    const record = set('banca', { weightKg: 80, reps: 10, isPR: true });
    expect(best(bench, [set('banca', { weightKg: 85, reps: 1 }), record])).toBe(record);
  });

  it('por repeticiones gana la de más repeticiones, y por tiempo la más larga', () => {
    const most = set('fondos', { reps: 15 });
    expect(best(dips, [set('fondos', { weightKg: 10, reps: 8 }), most])).toBe(most);
    const longest = set('plancha', { durationSec: 90 });
    expect(best(plank, [longest, set('plancha', { durationSec: 60 })])).toBe(longest);
  });
});

describe('fitExercises', () => {
  const items = ['a', 'b', 'c', 'd', 'e'].map((name) => ({ name, isPR: name === 'e' }));
  const names = (shown: { name: string }[]) => shown.map(({ name }) => name).join('');

  it('si entran todos no deja ninguno afuera', () => {
    expect(fitExercises(items, 5)).toEqual({ shown: items, more: 0 });
  });

  it('si no entran, deja un renglón para decir cuántos faltan y no pierde los récords', () => {
    const { shown, more } = fitExercises(items, 4);
    expect(names(shown)).toBe('abe');
    expect(more).toBe(2);
  });
});
