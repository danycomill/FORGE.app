import type { TrackingType } from '../contracts/exercises';
import type { Workout, WorkoutSet } from '../contracts/workouts';
import { workoutVolumeKg } from './workouts';

/** Lo que resume la tarjeta para historias de un entreno terminado (T-26). */

/** Cuánto se hizo, en la medida que mejor lo cuenta. */
export type WorkTotal = { unit: 'kg' | 'reps' | 'seconds'; value: number };

export type ExerciseSummary = {
  exerciseId: string;
  name: string;
  trackingType: TrackingType;
  setsCount: number;
  /** La serie para mostrar: la del récord si hubo uno y, si no, la mejor. */
  best: WorkoutSet;
  isPR: boolean;
  total: WorkTotal;
};

const sum = (values: readonly (number | null)[]): number =>
  values.reduce<number>((total, value) => total + (value ?? 0), 0);

/** Los kilos levantados; sin peso, las repeticiones; y si todo fue por tiempo, los segundos. */
export function workTotal(sets: readonly WorkoutSet[]): WorkTotal {
  const volumeKg = workoutVolumeKg(
    sets.map(({ weightKg, reps }) => ({ weightKg, reps, completed: true })),
  );
  if (volumeKg > 0) return { unit: 'kg', value: volumeKg };
  const reps = sum(sets.map((set) => set.reps));
  if (reps > 0) return { unit: 'reps', value: reps };
  return { unit: 'seconds', value: sum(sets.map((set) => set.durationSec)) };
}

/** Qué se mira primero, y qué desempata, para decir que una serie es mejor que otra. */
const score: Record<TrackingType, (set: WorkoutSet) => readonly [number, number]> = {
  weight_reps: ({ weightKg, reps }) => [weightKg ?? 0, reps ?? 0],
  reps: ({ weightKg, reps }) => [reps ?? 0, weightKg ?? 0],
  time: ({ durationSec }) => [durationSec ?? 0, 0],
};

function bestSet(trackingType: TrackingType, sets: readonly WorkoutSet[]): WorkoutSet | undefined {
  const records = sets.filter((set) => set.isPR);
  const [first, ...rest] = records.length > 0 ? records : sets;
  if (!first) return undefined;
  return rest.reduce((best, set) => {
    const [a, tieA] = score[trackingType](set);
    const [b, tieB] = score[trackingType](best);
    return a > b || (a === b && tieA > tieB) ? set : best;
  }, first);
}

/** Un renglón por ejercicio, en el orden del entreno. */
export function summarizeExercises({
  sets,
  exercises,
}: Pick<Workout, 'sets' | 'exercises'>): ExerciseSummary[] {
  const groups = new Map<string, WorkoutSet[]>();
  for (const set of sets) {
    groups.set(set.exerciseId, [...(groups.get(set.exerciseId) ?? []), set]);
  }
  return [...groups].flatMap(([exerciseId, group]) => {
    const exercise = exercises.find(({ id }) => id === exerciseId);
    const best = exercise && bestSet(exercise.trackingType, group);
    if (!exercise || !best) return [];
    return [
      {
        exerciseId,
        name: exercise.name,
        trackingType: exercise.trackingType,
        setsCount: group.length,
        best,
        isPR: best.isPR,
        total: workTotal(group),
      },
    ];
  });
}

/**
 * Los que entran en `rows` renglones, en su orden. Si no entran todos, el último renglón es para
 * decir cuántos faltan, y los que tienen récord no se quedan afuera.
 */
export function fitExercises<T extends { isPR: boolean }>(
  items: readonly T[],
  rows: number,
): { shown: T[]; more: number } {
  if (items.length <= rows) return { shown: [...items], more: 0 };
  const byInterest = [...items.filter((item) => item.isPR), ...items.filter((item) => !item.isPR)];
  const kept = new Set(byInterest.slice(0, rows - 1));
  return { shown: items.filter((item) => kept.has(item)), more: items.length - kept.size };
}
