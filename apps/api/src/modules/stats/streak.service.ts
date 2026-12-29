import { Injectable } from '@nestjs/common';
import {
  addDays,
  computeTemperature,
  evaluateStreak,
  localDate,
  roundKg,
  streakDays,
  type StreakEvaluation,
  type Temperature,
} from '@forge/shared';
import { fromDbDate, toDbDate } from '../../common/db-date';
import { notFound } from '../../common/errors';
import type { DailyActivity, Prisma, User, UserStats } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const dayMs = 24 * 60 * 60 * 1000;
/** Un entreno en curso deja abierto el día en que empezó, pero uno olvidado no frena la racha. */
const openWorkoutMaxMs = dayMs;
/** Siete días locales, con uno de margen por la zona horaria: el corte exacto es por día local. */
const verifiedMaxMs = 8 * dayMs;

type Db = Prisma.TransactionClient;

export type StreakSnapshot = {
  today: string;
  weeklyGoal: number;
  streakDays: number;
  longestStreak: number;
  shields: number;
  temperature: Temperature;
  /** Si hoy termina sin entrenar, se corta la racha o se gasta un escudo. */
  atRisk: boolean;
  /** Toda la actividad del usuario por día local. */
  activity: Map<string, Pick<DailyActivity, 'state' | 'sessions'> & { volumeKg: number }>;
};

/** Todo lo que hace falta para calcular la racha. */
type StreakData = {
  user: Pick<User, 'timezone' | 'weeklyGoal'>;
  stats: UserStats;
  open: { startedAt: Date } | null;
  days: DailyActivity[];
  verified: { startedAt: Date }[];
};

type StoredStats = Omit<UserStats, 'userId' | 'updatedAt'>;

@Injectable()
export class StreakService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Pone al día la racha, los escudos y la temperatura, y los devuelve. Es idempotente: la llaman
   * Forja, el perfil, Ligas y el job diario. Casi siempre no hay nada que guardar, así que primero
   * lee todo a la vez y sin lock; solo si algo cambió repite la cuenta con lock y la guarda.
   */
  async evaluate(userId: string, now: Date = new Date()): Promise<StreakSnapshot> {
    const [user, stats, open, days, verified] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { timezone: true, weeklyGoal: true },
      }),
      this.prisma.userStats.findUnique({ where: { userId } }),
      openWorkout(this.prisma, userId, now),
      this.prisma.dailyActivity.findMany({ where: { userId } }),
      verifiedWorkouts(this.prisma, userId, now),
    ]);
    if (!user) throw notFound('No encontramos ese usuario.');
    if (stats) {
      const { snapshot, changes, next } = compute({ user, stats, open, days, verified }, now);
      if (changes.length === 0 && isSaved(stats, next)) return snapshot;
    }
    return this.save(userId, user, stats === null, now);
  }

  /** El lock evita que dos evaluaciones a la vez gasten dos escudos. */
  private async save(
    userId: string,
    user: StreakData['user'],
    isNew: boolean,
    now: Date,
  ): Promise<StreakSnapshot> {
    return this.prisma.$transaction(async (tx) => {
      if (isNew) await tx.userStats.createMany({ data: { userId }, skipDuplicates: true });
      const [stats] = await tx.$queryRaw<UserStats[]>`
        SELECT * FROM "UserStats" WHERE "userId" = ${userId}::uuid FOR UPDATE
      `;
      if (!stats) throw notFound('No encontramos ese usuario.');
      // Antes que la actividad: si el entreno termina en el medio, el día queda abierto y se evalúa
      // la próxima vez. Al revés, se podría cortar una racha que el entreno salvaba.
      const open = await openWorkout(tx, userId, now);
      const days = await tx.dailyActivity.findMany({ where: { userId } });
      const verified = await verifiedWorkouts(tx, userId, now);

      const { snapshot, changes, next } = compute({ user, stats, open, days, verified }, now);
      await saveDays(tx, userId, changes);
      await tx.userStats.update({ where: { userId }, data: next });
      return snapshot;
    });
  }
}

const openWorkout = (db: Db, userId: string, now: Date) =>
  db.workoutSession.findFirst({
    where: {
      userId,
      status: 'active',
      startedAt: { gt: new Date(now.getTime() - openWorkoutMaxMs) },
    },
    select: { startedAt: true },
  });

const verifiedWorkouts = (db: Db, userId: string, now: Date) =>
  db.workoutSession.findMany({
    where: {
      userId,
      status: 'finished',
      verified: true,
      startedAt: { gte: new Date(now.getTime() - verifiedMaxMs) },
    },
    select: { startedAt: true },
  });

/** Los días congelados o cortados. De una vez: tras una ausencia pueden ser más de veinte. */
async function saveDays(
  tx: Db,
  userId: string,
  changes: StreakEvaluation['changes'],
): Promise<void> {
  if (changes.length === 0) return;
  await tx.dailyActivity.createMany({
    data: changes.map(({ date, state }) => ({ userId, date: toDbDate(date), state })),
    skipDuplicates: true,
  });
  // Los que ya existían, por un entreno demasiado corto para contar.
  for (const state of ['frozen', 'broken'] as const) {
    const dates = changes.filter((change) => change.state === state);
    if (dates.length === 0) continue;
    await tx.dailyActivity.updateMany({
      where: { userId, date: { in: dates.map(({ date }) => toDbDate(date)) } },
      data: { state },
    });
  }
}

/** La cuenta, sin tocar la base: lo que se muestra, los días que cambian y lo que hay que guardar. */
function compute(
  { user, stats, open, days: rows, verified }: StreakData,
  now: Date,
): { snapshot: StreakSnapshot; changes: StreakEvaluation['changes']; next: StoredStats } {
  const today = localDate(now, user.timezone);
  const activity: StreakSnapshot['activity'] = new Map(
    rows.map((row) => [
      fromDbDate(row.date),
      { state: row.state, sessions: row.sessions, volumeKg: row.volumeKg.toNumber() },
    ]),
  );
  const daysIn = (state: DailyActivity['state']) =>
    [...activity].filter(([, day]) => day.state === state).map(([date]) => date);

  const { state, changes } = evaluateStreak({
    state: {
      startedOn: stats.streakStartedOn && fromDbDate(stats.streakStartedOn),
      evaluatedOn: stats.lastEvaluatedOn && fromDbDate(stats.lastEvaluatedOn),
      longest: stats.longestStreak,
      shields: stats.shields,
    },
    trainedDays: daysIn('trained'),
    frozenDays: daysIn('frozen'),
    weeklyGoal: user.weeklyGoal,
    today,
    ...(open ? { closedThrough: addDays(localDate(open.startedAt, user.timezone), -1) } : {}),
  });
  for (const change of changes) {
    const before = activity.get(change.date);
    activity.set(change.date, {
      state: change.state,
      sessions: before?.sessions ?? 0,
      volumeKg: before?.volumeKg ?? 0,
    });
  }

  // Lo que pasaría mañana si hoy queda sin entrenar.
  const tomorrow = evaluateStreak({
    state,
    trainedDays: daysIn('trained'),
    frozenDays: daysIn('frozen'),
    weeklyGoal: user.weeklyGoal,
    today: addDays(today, 1),
  }).state;
  const atRisk =
    !open &&
    state.startedOn !== null &&
    (tomorrow.startedOn === null || tomorrow.shields < state.shields);

  const weekAgo = addDays(today, -6);
  const days = streakDays(state);
  const temperature = computeTemperature({
    streakDays: days,
    volumeKg: roundKg(
      [...activity]
        .filter(([date]) => date >= weekAgo && date <= today)
        .reduce((total, [, day]) => total + day.volumeKg, 0),
    ),
    verifiedSessions: verified.filter(
      ({ startedAt }) => localDate(startedAt, user.timezone) >= weekAgo,
    ).length,
  });

  return {
    snapshot: {
      today,
      weeklyGoal: user.weeklyGoal,
      streakDays: days,
      longestStreak: state.longest,
      shields: state.shields,
      temperature,
      atRisk,
      activity,
    },
    changes,
    next: {
      streakDays: days,
      streakStartedOn: state.startedOn ? toDbDate(state.startedOn) : null,
      longestStreak: state.longest,
      shields: state.shields,
      lastEvaluatedOn: state.evaluatedOn ? toDbDate(state.evaluatedOn) : null,
      temperature: temperature.temperature,
      level: temperature.level,
    },
  };
}

function isSaved(stats: UserStats, next: StoredStats): boolean {
  const plain = (value: string | number | Date | null) =>
    value instanceof Date ? value.getTime() : value;
  return (Object.keys(next) as (keyof StoredStats)[]).every(
    (key) => plain(stats[key]) === plain(next[key]),
  );
}
