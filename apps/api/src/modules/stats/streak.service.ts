import { Injectable } from '@nestjs/common';
import {
  addDays,
  computeTemperature,
  evaluateStreak,
  localDate,
  roundKg,
  streakDays,
  type StreakState,
  type Temperature,
} from '@forge/shared';
import { fromDbDate, toDbDate } from '../../common/db-date';
import { notFound } from '../../common/errors';
import type { DailyActivity } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/** Un entreno en curso deja abierto el día en que empezó, pero uno olvidado no frena la racha. */
const openWorkoutMaxMs = 24 * 60 * 60 * 1000;

export type StreakSnapshot = {
  today: string;
  weeklyGoal: number;
  streakDays: number;
  longestStreak: number;
  shields: number;
  temperature: Temperature;
  /** Toda la actividad del usuario por día local. */
  activity: Map<string, Pick<DailyActivity, 'state' | 'sessions'> & { volumeKg: number }>;
};

@Injectable()
export class StreakService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Pone al día la racha, los escudos y la temperatura, y los devuelve. Es idempotente: la llaman
   * Forja, el perfil y el job diario, y el lock evita que dos a la vez gasten dos escudos.
   */
  async evaluate(userId: string, now: Date = new Date()): Promise<StreakSnapshot> {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { timezone: true, weeklyGoal: true },
      });
      if (!user) throw notFound('No encontramos ese usuario.');
      const today = localDate(now, user.timezone);

      await tx.userStats.createMany({ data: { userId }, skipDuplicates: true });
      await tx.$queryRaw`SELECT 1 FROM "UserStats" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
      const stats = await tx.userStats.findUniqueOrThrow({ where: { userId } });

      // Antes que la actividad: si el entreno termina en el medio, el día queda abierto y se evalúa
      // la próxima vez. Al revés, se podría cortar una racha que el entreno salvaba.
      const open = await tx.workoutSession.findFirst({
        where: {
          userId,
          status: 'active',
          startedAt: { gt: new Date(now.getTime() - openWorkoutMaxMs) },
        },
        select: { startedAt: true },
      });
      const rows = await tx.dailyActivity.findMany({ where: { userId } });
      const activity: StreakSnapshot['activity'] = new Map(
        rows.map((row) => [
          fromDbDate(row.date),
          { state: row.state, sessions: row.sessions, volumeKg: row.volumeKg.toNumber() },
        ]),
      );
      const daysIn = (state: DailyActivity['state']) =>
        [...activity].filter(([, day]) => day.state === state).map(([date]) => date);

      const previous: StreakState = {
        startedOn: stats.streakStartedOn && fromDbDate(stats.streakStartedOn),
        evaluatedOn: stats.lastEvaluatedOn && fromDbDate(stats.lastEvaluatedOn),
        longest: stats.longestStreak,
        shields: stats.shields,
      };
      const { state, changes } = evaluateStreak({
        state: previous,
        trainedDays: daysIn('trained'),
        frozenDays: daysIn('frozen'),
        weeklyGoal: user.weeklyGoal,
        today,
        ...(open ? { closedThrough: addDays(localDate(open.startedAt, user.timezone), -1) } : {}),
      });

      for (const change of changes) {
        const date = toDbDate(change.date);
        await tx.dailyActivity.upsert({
          where: { userId_date: { userId, date } },
          create: { userId, date, state: change.state },
          update: { state: change.state },
        });
        const before = activity.get(change.date);
        activity.set(change.date, {
          state: change.state,
          sessions: before?.sessions ?? 0,
          volumeKg: before?.volumeKg ?? 0,
        });
      }

      const weekAgo = addDays(today, -6);
      const verified = await tx.workoutSession.findMany({
        where: {
          userId,
          status: 'finished',
          verified: true,
          // Un día de margen por la zona horaria; el corte exacto es por día local.
          startedAt: { gte: toDbDate(addDays(weekAgo, -1)) },
        },
        select: { startedAt: true },
      });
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

      await tx.userStats.update({
        where: { userId },
        data: {
          streakDays: days,
          streakStartedOn: state.startedOn ? toDbDate(state.startedOn) : null,
          longestStreak: state.longest,
          shields: state.shields,
          lastEvaluatedOn: state.evaluatedOn ? toDbDate(state.evaluatedOn) : null,
          temperature: temperature.temperature,
          level: temperature.level,
        },
      });

      return {
        today,
        weeklyGoal: user.weeklyGoal,
        streakDays: days,
        longestStreak: state.longest,
        shields: state.shields,
        temperature,
        activity,
      };
    });
  }
}
