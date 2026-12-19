import type { Routine, RoutineSummary, UserSummary } from '@forge/shared';
import type { Prisma } from '../../generated/prisma/client';
import { toExercise } from '../exercises/exercise.mapper';
import { userSummarySelect } from '../users/user.mapper';

/** Lo que hace falta para responder una `Routine` completa. */
export const routineInclude = {
  author: { select: userSummarySelect },
  exercises: { orderBy: { order: 'asc' }, include: { exercise: true } },
} satisfies Prisma.RoutineInclude;

/** Lo que hace falta para las listas: sin los ejercicios, solo cuántos son. */
export const routineSummaryInclude = {
  author: { select: userSummarySelect },
  _count: { select: { exercises: true } },
} satisfies Prisma.RoutineInclude;

type RoutineRow = Prisma.RoutineGetPayload<{ include: typeof routineInclude }>;
type RoutineSummaryRow = Prisma.RoutineGetPayload<{ include: typeof routineSummaryInclude }>;

function toBase(row: Prisma.RoutineGetPayload<object> & { author: UserSummary }) {
  return {
    id: row.id,
    author: row.author,
    title: row.title,
    description: row.description,
    isPublic: row.isPublic,
    copiedFromId: row.copiedFromId,
    copiesCount: row.copiesCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toRoutineSummary(row: RoutineSummaryRow): RoutineSummary {
  return { ...toBase(row), exercisesCount: row._count.exercises };
}

export function toRoutine(row: RoutineRow): Routine {
  // Un ejercicio puede repetirse en la rutina: en `exercises` va una sola vez.
  const exercises = new Map(row.exercises.map((item) => [item.exerciseId, item.exercise]));
  return {
    ...toBase(row),
    items: row.exercises.map((item) => ({
      exerciseId: item.exerciseId,
      order: item.order,
      targetSets: item.targetSets,
      targetReps: item.targetReps,
      notes: item.notes,
    })),
    exercises: [...exercises.values()].map(toExercise),
  };
}
