import type { Comment, Post, PostExercise } from '@forge/shared';
import type { Prisma } from '../../generated/prisma/client';
import { userSummarySelect } from '../users/user.mapper';

/** Todo lo que muestra una card del feed, visto por `viewerId`, en una sola consulta. */
export const postInclude = (viewerId: string) =>
  ({
    author: { select: userSummarySelect },
    likes: { where: { userId: viewerId }, select: { userId: true } },
    workoutSession: {
      include: {
        gym: { select: { name: true } },
        personalRecords: {
          orderBy: [{ achievedAt: 'asc' }, { id: 'asc' }],
          include: { exercise: { select: { name: true } } },
        },
        sets: {
          where: { completedAt: { not: null } },
          orderBy: { order: 'asc' },
          select: {
            weightKg: true,
            reps: true,
            durationSec: true,
            exercise: {
              select: { id: true, name: true, slug: true, muscleGroup: true, equipment: true },
            },
          },
        },
      },
    },
    routine: { include: { _count: { select: { exercises: true } } } },
    record: { include: { exercise: { select: { name: true } } } },
    duel: {
      include: {
        exercise: { select: { name: true } },
        challenger: { select: userSummarySelect },
        opponent: { select: userSummarySelect },
        winner: { select: userSummarySelect },
        attempts: { select: { userId: true, reps: true } },
      },
    },
  }) satisfies Prisma.PostInclude;

type PostRow = Prisma.PostGetPayload<{ include: ReturnType<typeof postInclude> }>;

export const commentInclude = {
  author: { select: userSummarySelect },
} satisfies Prisma.CommentInclude;

type CommentRow = Prisma.CommentGetPayload<{ include: typeof commentInclude }>;

type SetRow = NonNullable<PostRow['workoutSession']>['sets'][number];

/** Una fila por ejercicio, en el orden en que se hizo, con cuántas series y la mejor. */
function exercisesOf(sets: readonly SetRow[]): PostExercise[] {
  const byId = new Map<string, PostExercise>();
  for (const { exercise, weightKg, reps, durationSec } of sets) {
    const { id, ...shown } = exercise;
    const done = { weightKg: weightKg?.toNumber() ?? null, reps, durationSec };
    const best = byId.get(id);
    if (!best) byId.set(id, { ...shown, sets: 1, ...done });
    else Object.assign(best, { sets: best.sets + 1 }, isBetter(done, best) && done);
  }
  return [...byId.values()];
}

type Marks = Pick<PostExercise, 'weightKg' | 'reps' | 'durationSec'>;

function isBetter(a: Marks, b: Marks): boolean {
  const byWeight = (a.weightKg ?? 0) - (b.weightKg ?? 0);
  if (byWeight !== 0) return byWeight > 0;
  return (a.reps ?? a.durationSec ?? 0) > (b.reps ?? b.durationSec ?? 0);
}

export function toPost(row: PostRow): Post {
  const { workoutSession: workout, routine, record, duel } = row;
  const repsOf = (userId: string) =>
    duel?.attempts.find((attempt) => attempt.userId === userId)?.reps ?? 0;
  return {
    id: row.id,
    author: row.author,
    type: row.type,
    text: row.text,
    imageUrl: row.imageUrl,
    likesCount: row.likesCount,
    commentsCount: row.commentsCount,
    likedByMe: row.likes.length > 0,
    createdAt: row.createdAt.toISOString(),
    workout: workout && {
      workoutId: workout.id,
      title: workout.title,
      durationSec: workout.durationSec,
      volumeKg: workout.volumeKg.toNumber(),
      setsCount: workout.setsCount,
      prCount: workout.prCount,
      verified: workout.verified,
      gymName: workout.gym?.name ?? null,
      highlights: workout.personalRecords.map(({ exercise, type, value }) => ({
        exerciseName: exercise.name,
        type,
        value: value.toNumber(),
      })),
      exercises: exercisesOf(workout.sets),
    },
    routine: routine && {
      routineId: routine.id,
      title: routine.title,
      exercisesCount: routine._count.exercises,
      copiesCount: routine.copiesCount,
    },
    record: record && {
      recordId: record.id,
      exerciseName: record.exercise.name,
      type: record.type,
      value: record.value.toNumber(),
      verified: record.verified,
    },
    duel: duel && {
      duelId: duel.id,
      exerciseName: duel.exercise.name,
      challenger: duel.challenger,
      opponent: duel.opponent,
      challengerReps: repsOf(duel.challengerId),
      opponentReps: repsOf(duel.opponentId),
      winner: duel.winner,
    },
  };
}

export function toComment(row: CommentRow): Comment {
  return {
    id: row.id,
    postId: row.postId,
    author: row.author,
    text: row.text,
    imageUrl: row.imageUrl,
    createdAt: row.createdAt.toISOString(),
  };
}
