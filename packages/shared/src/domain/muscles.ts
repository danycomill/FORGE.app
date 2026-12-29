import type { Exercise, MuscleGroup } from '../contracts/exercises';
import type { WorkoutSet } from '../contracts/workouts';

/** Los músculos que se pueden señalar en un cuerpo. "Cuerpo completo" los cuenta a todos. */
export const bodyMuscles = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
] as const satisfies readonly MuscleGroup[];

export type BodyMuscle = (typeof bodyMuscles)[number];
export type MuscleSets = Partial<Record<BodyMuscle, number>>;

type Work = {
  exercises: readonly Pick<Exercise, 'id' | 'muscleGroup'>[];
  sets: readonly Pick<WorkoutSet, 'exerciseId'>[];
};

/** Series que recibió cada músculo. Cardio no suma en ninguno. */
export function muscleSets(work: readonly Work[]): MuscleSets {
  const total: MuscleSets = {};
  for (const { exercises, sets } of work) {
    const groups = new Map(exercises.map(({ id, muscleGroup }) => [id, muscleGroup]));
    for (const { exerciseId } of sets) {
      const group = groups.get(exerciseId);
      const hit = bodyMuscles.filter((muscle) => muscle === group || group === 'full_body');
      for (const muscle of hit) total[muscle] = (total[muscle] ?? 0) + 1;
    }
  }
  return total;
}
