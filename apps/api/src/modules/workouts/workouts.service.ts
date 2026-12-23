import { Injectable, NotFoundException } from '@nestjs/common';
import {
  defaultWorkoutTitle,
  detectRecords,
  localDate,
  trainedDayMinDurationSec,
  workoutErrorCodes,
  workoutVolumeKg,
  type FinishWorkoutRequest,
  type FinishWorkoutResponse,
  type NewRecord,
  type PaginationQuery,
  type RecordDetection,
  type SetValues,
  type StartWorkoutRequest,
  type TrackingType,
  type UpsertSetRequest,
  type Workout,
  type WorkoutList,
  type WorkoutSet,
  type WorkoutShare,
} from '@forge/shared';
import { conflict, notFound } from '../../common/errors';
import { decodeCursor, encodeCursor } from '../../common/cursor';
import type { Prisma, WorkoutSession } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { GymsService } from '../gyms/gyms.service';
import { StreakService } from '../stats/streak.service';
import { RecordsService } from './records.service';
import {
  setOrder,
  summaryInclude,
  toWorkout,
  toWorkoutSet,
  toWorkoutSummary,
  workoutInclude,
} from './workout.mapper';

type Db = Prisma.TransactionClient;

const setWithTracking = {
  exercise: { select: { trackingType: true } },
} satisfies Prisma.WorkoutSetInclude;

type SetRow = Prisma.WorkoutSetGetPayload<{ include: typeof setWithTracking }>;

/** Resultado de recalcular una sesión: totales y récords por ejercicio, en el orden del entreno. */
type Recalculation = {
  volumeKg: number;
  setsCount: number;
  prCount: number;
  byExercise: { exerciseId: string; sets: SetRow[]; detection: RecordDetection }[];
};

const workoutNotFound = () => notFound('No encontramos ese entreno.');

const toSetValues = (set: SetRow): SetValues => ({
  weightKg: set.weightKg === null ? null : set.weightKg.toNumber(),
  reps: set.reps,
  completed: set.completedAt !== null,
});

@Injectable()
export class WorkoutsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly records: RecordsService,
    private readonly gyms: GymsService,
    private readonly streaks: StreakService,
  ) {}

  /** Empieza un entreno. Hay uno en curso por usuario: el lock evita dos inicios a la vez. */
  async start(userId: string, input: StartWorkoutRequest): Promise<Workout> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const active = await tx.workoutSession.findFirst({
        where: { userId, status: 'active' },
        select: { id: true },
      });
      if (active) throw conflict(workoutErrorCodes.alreadyActive, 'Ya tienes un entreno en curso.');

      let title = input.title;
      if (input.routineId) {
        const routine = await tx.routine.findFirst({
          where: { id: input.routineId, OR: [{ authorId: userId }, { isPublic: true }] },
          select: { title: true },
        });
        if (!routine) throw notFound('No encontramos esa rutina.');
        title ??= routine.title;
      }
      if (input.gymId) {
        const gym = await tx.gym.findUnique({ where: { id: input.gymId }, select: { id: true } });
        if (!gym) throw notFound('No encontramos ese gym.');
      }

      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { timezone: true, gymId: true },
      });
      const checkin = input.location
        ? await this.gyms.checkin(input.location, user.gymId, tx)
        : null;
      const startedAt = new Date();
      const session = await tx.workoutSession.create({
        data: {
          userId,
          routineId: input.routineId ?? null,
          gymId: checkin?.gymId ?? input.gymId ?? null,
          verified: checkin?.verified ?? false,
          checkinDistanceM: checkin?.distanceM ?? null,
          title: title ?? defaultWorkoutTitle(startedAt, user.timezone),
          startedAt,
        },
        include: workoutInclude,
      });
      return toWorkout(session);
    });
  }

  async active(userId: string): Promise<Workout> {
    const session = await this.prisma.workoutSession.findFirst({
      where: { userId, status: 'active' },
      include: workoutInclude,
    });
    if (!session) {
      throw new NotFoundException({
        error: { code: workoutErrorCodes.noActive, message: 'No tienes un entreno en curso.' },
      });
    }
    return toWorkout(session);
  }

  /** Los entrenos terminados son públicos (docs/10 §2.6). El que está en curso, solo de su dueño. */
  async get(userId: string, workoutId: string): Promise<Workout> {
    const session = await this.prisma.workoutSession.findUnique({
      where: { id: workoutId },
      include: workoutInclude,
    });
    const hidden =
      !session ||
      session.status === 'discarded' ||
      (session.status === 'active' && session.userId !== userId);
    if (hidden) throw workoutNotFound();
    return toWorkout(session);
  }

  /** Lo que lleva la tarjeta para historias (T-26). Solo la arma su dueño: lleva su racha y su @. */
  async share(userId: string, workoutId: string): Promise<WorkoutShare> {
    const mine = { userId, status: 'finished' } as const;
    const session = await this.prisma.workoutSession.findFirst({
      where: { id: workoutId, ...mine },
      include: {
        ...workoutInclude,
        posts: { where: { type: 'workout' }, select: { id: true }, take: 1 },
      },
    });
    if (!session) throw workoutNotFound();
    const { startedAt, posts } = session;

    const earlier = await this.prisma.workoutSession.count({
      where: {
        ...mine,
        OR: [{ startedAt: { lt: startedAt } }, { startedAt, id: { lt: workoutId } }],
      },
    });
    const { streakDays } = await this.streaks.evaluate(userId);
    return {
      workout: toWorkout(session),
      number: earlier + 1,
      streakDays,
      postId: posts[0]?.id ?? null,
    };
  }

  /** Crea o edita una serie. Es idempotente: el `clientId` lo genera la app. */
  async upsertSet(
    userId: string,
    workoutId: string,
    clientId: string,
    input: UpsertSetRequest,
  ): Promise<WorkoutSet> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockActive(tx, userId, workoutId);

      const exercise = await tx.exercise.findUnique({
        where: { id: input.exerciseId },
        select: { id: true },
      });
      if (!exercise) throw notFound('No encontramos ese ejercicio.');

      const existing = await tx.workoutSet.findUnique({
        where: { id: clientId },
        select: { sessionId: true },
      });
      if (existing && existing.sessionId !== workoutId) {
        throw conflict(workoutErrorCodes.setIdTaken, 'Esa serie ya es de otro entreno.');
      }

      const data = {
        exerciseId: input.exerciseId,
        order: input.order,
        weightKg: input.weightKg,
        reps: input.reps,
        durationSec: input.durationSec,
        completedAt: input.completedAt === null ? null : new Date(input.completedAt),
      };
      await tx.workoutSet.upsert({
        where: { id: clientId },
        create: { id: clientId, sessionId: workoutId, ...data },
        update: data,
      });
      await this.recalculate(tx, userId, workoutId);
      return toWorkoutSet(await tx.workoutSet.findUniqueOrThrow({ where: { id: clientId } }));
    });
  }

  /** Borra una serie. Si ya no existe no es error: reintentar el borrado da lo mismo. */
  async deleteSet(userId: string, workoutId: string, clientId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.lockActive(tx, userId, workoutId);
      await tx.workoutSet.deleteMany({ where: { id: clientId, sessionId: workoutId } });
      await this.recalculate(tx, userId, workoutId);
    });
  }

  /**
   * Cierra el entreno en una sola transacción: récords, actividad del día y post. Si algo falla no
   * queda nada a medias, y por el lock dos pedidos a la vez no lo cierran dos veces.
   */
  async finish(
    userId: string,
    workoutId: string,
    input: FinishWorkoutRequest,
  ): Promise<FinishWorkoutResponse> {
    return this.prisma.$transaction(async (tx) => {
      const session = await this.lockActive(tx, userId, workoutId);
      const result = await this.recalculate(tx, userId, workoutId);
      if (result.setsCount === 0) {
        throw conflict(
          workoutErrorCodes.empty,
          'Marca al menos una serie para terminar el entreno.',
        );
      }

      // Las que quedaron sin marcar no se hicieron: no van al historial (docs/05-reglas.md §3).
      await tx.workoutSet.deleteMany({ where: { sessionId: workoutId, completedAt: null } });

      const endedAt = new Date();
      const durationSec = Math.max(
        0,
        Math.round((endedAt.getTime() - session.startedAt.getTime()) / 1000),
      );

      const newRecords: NewRecord[] = [];
      for (const { exerciseId, sets, detection } of result.byExercise) {
        for (const record of detection.records) {
          const set = sets[record.setIndex];
          if (!set) continue;
          await tx.personalRecord.create({
            data: {
              userId,
              exerciseId,
              type: record.type,
              value: record.value,
              weightKg: set.weightKg,
              reps: set.reps,
              sessionId: workoutId,
              verified: session.verified,
              achievedAt: set.completedAt ?? endedAt,
            },
          });
          newRecords.push({
            exerciseId,
            type: record.type,
            value: record.value,
            previousValue: record.previousValue,
          });
        }
      }

      const finished = await tx.workoutSession.update({
        where: { id: workoutId },
        data: {
          status: 'finished',
          endedAt,
          durationSec,
          ...(input.title ? { title: input.title } : {}),
        },
        include: workoutInclude,
      });

      // Actividad del día (docs/05-reglas.md §1): cuenta el día en que empezó, en la zona del usuario.
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { timezone: true },
      });
      const date = new Date(`${localDate(session.startedAt, user.timezone)}T00:00:00.000Z`);
      const trained = durationSec >= trainedDayMinDurationSec;
      await tx.dailyActivity.upsert({
        where: { userId_date: { userId, date } },
        create: {
          userId,
          date,
          sessions: 1,
          volumeKg: result.volumeKg,
          verified: session.verified,
          state: trained ? 'trained' : 'rest',
        },
        update: {
          sessions: { increment: 1 },
          volumeKg: { increment: result.volumeKg },
          ...(session.verified ? { verified: true } : {}),
          ...(trained ? { state: 'trained' as const } : {}),
        },
      });

      const post = input.publish
        ? await tx.post.create({
            data: {
              authorId: userId,
              type: 'workout',
              workoutSessionId: workoutId,
              text: input.text ?? null,
            },
            select: { id: true },
          })
        : null;

      return { workout: toWorkout(finished), newRecords, postId: post?.id ?? null };
    });
  }

  /** Descarta el entreno en curso. Descartarlo de nuevo no es error. */
  async discard(userId: string, workoutId: string): Promise<void> {
    const session = await this.prisma.workoutSession.findUnique({
      where: { id: workoutId },
      select: { userId: true, status: true },
    });
    if (!session || session.userId !== userId) throw workoutNotFound();
    if (session.status === 'discarded') return;
    if (session.status === 'finished') {
      throw conflict(workoutErrorCodes.notActive, 'Solo puedes descartar un entreno en curso.');
    }
    await this.prisma.workoutSession.updateMany({
      where: { id: workoutId, status: 'active' },
      data: { status: 'discarded', endedAt: new Date() },
    });
  }

  /** `GET /users/:id/workouts`: los terminados, del más nuevo al más viejo, por cursor. */
  async listForUser(userId: string, query: PaginationQuery): Promise<WorkoutList> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw notFound('No encontramos ese usuario.');

    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const rows = await this.prisma.workoutSession.findMany({
      where: {
        userId,
        status: 'finished',
        ...(cursor
          ? {
              OR: [
                { startedAt: { lt: cursor.at } },
                { startedAt: cursor.at, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      include: summaryInclude,
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });

    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: page.map(toWorkoutSummary),
      nextCursor:
        rows.length > query.limit && last
          ? encodeCursor({ at: last.startedAt, id: last.id })
          : null,
    };
  }

  /** Bloquea la sesión hasta el fin de la transacción y valida que sea del usuario y siga en curso. */
  private async lockActive(tx: Db, userId: string, workoutId: string): Promise<WorkoutSession> {
    await tx.$queryRaw`SELECT 1 FROM "WorkoutSession" WHERE id = ${workoutId}::uuid FOR UPDATE`;
    const session = await tx.workoutSession.findUnique({ where: { id: workoutId } });
    if (!session || session.userId !== userId) throw workoutNotFound();
    if (session.status !== 'active') {
      throw conflict(workoutErrorCodes.notActive, 'Este entreno ya no está en curso.');
    }
    return session;
  }

  /**
   * Recalcula el PR de cada serie y los totales de la sesión contra las marcas vigentes, con la
   * misma función que usa la app para el tag "PR" en vivo (docs/05-reglas.md §3).
   */
  private async recalculate(tx: Db, userId: string, workoutId: string): Promise<Recalculation> {
    const sets = await tx.workoutSet.findMany({
      where: { sessionId: workoutId },
      include: setWithTracking,
      orderBy: setOrder,
    });

    const groups = new Map<string, { trackingType: TrackingType; sets: SetRow[] }>();
    for (const set of sets) {
      const group = groups.get(set.exerciseId) ?? {
        trackingType: set.exercise.trackingType,
        sets: [],
      };
      group.sets.push(set);
      groups.set(set.exerciseId, group);
    }
    const marks = await this.records.currentMarks(userId, [...groups.keys()], tx);

    const isPR = new Map<string, boolean>();
    const byExercise = [...groups].map(([exerciseId, group]) => {
      const detection = detectRecords(
        group.trackingType,
        marks.get(exerciseId) ?? {},
        group.sets.map(toSetValues),
      );
      group.sets.forEach((set, index) => isPR.set(set.id, detection.isPR[index] ?? false));
      return { exerciseId, sets: group.sets, detection };
    });

    for (const value of [true, false]) {
      const ids = sets
        .filter((set) => (isPR.get(set.id) ?? false) === value && set.isPR !== value)
        .map((set) => set.id);
      if (ids.length > 0) {
        await tx.workoutSet.updateMany({ where: { id: { in: ids } }, data: { isPR: value } });
      }
    }

    const values = sets.map(toSetValues);
    const totals = {
      volumeKg: workoutVolumeKg(values),
      setsCount: values.filter((set) => set.completed).length,
      prCount: [...isPR.values()].filter(Boolean).length,
    };
    await tx.workoutSession.update({ where: { id: workoutId }, data: totals });
    return { ...totals, byExercise };
  }
}
