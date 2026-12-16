import type { PersonalRecord, Workout, WorkoutSet, WorkoutSummary } from '@forge/shared';
import type {
  Prisma,
  PersonalRecord as PersonalRecordRow,
  WorkoutSession,
  WorkoutSet as WorkoutSetRow,
} from '../../generated/prisma/client';
import { toExercise } from '../exercises/exercise.mapper';

/** Orden de las series: el del entreno, y ante empate, el de marcado. */
export const setOrder = [
  { order: 'asc' },
  { completedAt: 'asc' },
  { id: 'asc' },
] satisfies Prisma.WorkoutSetOrderByWithRelationInput[];

/** Lo que hace falta para responder un `Workout` completo. */
export const workoutInclude = {
  sets: { orderBy: setOrder, include: { exercise: true } },
} satisfies Prisma.WorkoutSessionInclude;

export type WorkoutWithSets = Prisma.WorkoutSessionGetPayload<{ include: typeof workoutInclude }>;

const decimal = (value: Prisma.Decimal | null): number | null =>
  value === null ? null : value.toNumber();

export function toWorkoutSet(row: WorkoutSetRow): WorkoutSet {
  return {
    clientId: row.id,
    exerciseId: row.exerciseId,
    order: row.order,
    weightKg: decimal(row.weightKg),
    reps: row.reps,
    durationSec: row.durationSec,
    isPR: row.isPR,
    completedAt: row.completedAt?.toISOString() ?? null,
  };
}

export function toWorkoutSummary(row: WorkoutSession): WorkoutSummary {
  return {
    id: row.id,
    userId: row.userId,
    routineId: row.routineId,
    gymId: row.gymId,
    title: row.title,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    endedAt: row.endedAt?.toISOString() ?? null,
    durationSec: row.durationSec,
    volumeKg: row.volumeKg.toNumber(),
    setsCount: row.setsCount,
    prCount: row.prCount,
    verified: row.verified,
    checkinDistanceM: row.checkinDistanceM,
  };
}

export function toWorkout(row: WorkoutWithSets): Workout {
  const exercises = new Map(row.sets.map((set) => [set.exercise.id, set.exercise]));
  return {
    ...toWorkoutSummary(row),
    sets: row.sets.map(toWorkoutSet),
    exercises: [...exercises.values()].map(toExercise),
  };
}

export function toPersonalRecord(row: PersonalRecordRow): PersonalRecord {
  return {
    id: row.id,
    exerciseId: row.exerciseId,
    type: row.type,
    value: row.value.toNumber(),
    weightKg: decimal(row.weightKg),
    reps: row.reps,
    verified: row.verified,
    achievedAt: row.achievedAt.toISOString(),
  };
}
