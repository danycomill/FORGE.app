import { Injectable } from '@nestjs/common';
import {
  addDays,
  roundKg,
  weekStart,
  type Forge,
  type FriendsTrainingResponse,
  type UserStats,
  type WeekDay,
} from '@forge/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { userSummarySelect } from '../users/user.mapper';
import { StreakService, type StreakSnapshot } from './streak.service';

/** Los tres básicos del muro de récords, por su slug del catálogo. */
const bigThree = { squat: 'sentadilla', bench: 'press-banca', deadlift: 'peso-muerto' } as const;

/** Un entreno sin terminar más viejo que esto quedó olvidado: no es "entrenando ahora". */
const trainingNowMaxMs = 6 * 60 * 60 * 1000;
const friendsLimit = 50;

const intensityDays = 28;
const minIntensity = 1 / 3;
const calendarDays = 365;

@Injectable()
export class StatsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly streaks: StreakService,
  ) {}

  async forge(userId: string, now: Date = new Date()): Promise<Forge> {
    const snapshot = await this.streaks.evaluate(userId, now);
    const week = toWeek(snapshot);
    return {
      streakDays: snapshot.streakDays,
      longestStreak: snapshot.longestStreak,
      shields: snapshot.shields,
      weeklyGoal: snapshot.weeklyGoal,
      trainedThisWeek: week.filter((day) => day.state === 'trained').length,
      ...snapshot.temperature,
      week,
    };
  }

  async userStats(userId: string, now: Date = new Date()): Promise<UserStats> {
    const [snapshot, totals, recordsWall] = await Promise.all([
      this.streaks.evaluate(userId, now),
      this.prisma.workoutSession.aggregate({
        where: { userId, status: 'finished' },
        _count: true,
        _sum: { volumeKg: true },
      }),
      this.recordsWall(userId),
    ]);
    const from = addDays(snapshot.today, 1 - calendarDays);
    const days = [...snapshot.activity].sort(([a], [b]) => (a < b ? -1 : 1));
    return {
      userId,
      today: snapshot.today,
      level: snapshot.temperature.level,
      heat: snapshot.temperature.heat,
      streakDays: snapshot.streakDays,
      calendar: days
        .filter(([date]) => date >= from && date <= snapshot.today)
        .map(([date, { state, volumeKg, sessions }]) => ({ date, state, volumeKg, sessions })),
      totals: {
        workouts: totals._count,
        volumeKg: totals._sum.volumeKg?.toNumber() ?? 0,
        trainingDays: days.filter(([, day]) => day.state === 'trained').length,
      },
      recordsWall,
    };
  }

  /** Seguidos con un entreno en curso, del que empezó último al primero. */
  async friendsTraining(userId: string, now: Date = new Date()): Promise<FriendsTrainingResponse> {
    const sessions = await this.prisma.workoutSession.findMany({
      where: {
        status: 'active',
        startedAt: { gt: new Date(now.getTime() - trainingNowMaxMs) },
        user: { followers: { some: { followerId: userId } } },
      },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      take: friendsLimit,
      select: {
        id: true,
        startedAt: true,
        user: { select: userSummarySelect },
        gym: { select: { name: true } },
        sets: {
          where: { completedAt: { not: null } },
          orderBy: [{ completedAt: 'desc' }, { order: 'desc' }],
          take: 1,
          select: { weightKg: true, reps: true, exercise: { select: { name: true } } },
        },
      },
    });
    return {
      items: sessions.map(({ id, startedAt, user, gym, sets: [last] }) => ({
        user,
        workoutId: id,
        startedAt: startedAt.toISOString(),
        gymName: gym?.name ?? null,
        lastSet: last
          ? {
              exerciseName: last.exercise.name,
              weightKg: last.weightKg?.toNumber() ?? null,
              reps: last.reps,
            }
          : null,
      })),
    };
  }

  private async recordsWall(userId: string): Promise<UserStats['recordsWall']> {
    const best = async (slug: string): Promise<number | null> => {
      const { _max } = await this.prisma.personalRecord.aggregate({
        where: { userId, type: 'max_weight', exercise: { slug } },
        _max: { value: true },
      });
      return _max.value?.toNumber() ?? null;
    };
    const [squatKg, benchKg, deadliftKg] = await Promise.all([
      best(bigThree.squat),
      best(bigThree.bench),
      best(bigThree.deadlift),
    ]);
    const totalKg =
      squatKg === null || benchKg === null || deadliftKg === null
        ? null
        : roundKg(squatKg + benchKg + deadliftKg);
    return {
      squatKg,
      benchKg,
      deadliftKg,
      totalKg,
      cityTopPercent: totalKg === null ? null : await this.cityTopPercent(userId),
    };
  }

  /** "Top 8 %" de su ciudad por total, solo con marcas verificadas (docs/05-reglas.md §3). */
  private async cityTopPercent(userId: string): Promise<number | null> {
    const [row] = await this.prisma.$queryRaw<{ percent: number }[]>`
      WITH best AS (
        SELECT pr."userId", pr."exerciseId", MAX(pr.value) AS kg
        FROM "PersonalRecord" pr
        JOIN "Exercise" e ON e.id = pr."exerciseId"
        JOIN "User" u ON u.id = pr."userId"
        JOIN "User" me ON me.id = ${userId}::uuid
        WHERE pr.type = 'max_weight'
          AND pr.verified
          AND e.slug IN (${bigThree.squat}, ${bigThree.bench}, ${bigThree.deadlift})
          AND LOWER(u.city) = LOWER(me.city)
          AND u.country IS NOT DISTINCT FROM me.country
        GROUP BY pr."userId", pr."exerciseId"
      ), totals AS (
        SELECT "userId", SUM(kg) AS kg FROM best GROUP BY "userId" HAVING COUNT(*) = 3
      ), ranked AS (
        SELECT "userId", RANK() OVER (ORDER BY kg DESC) AS rank, COUNT(*) OVER () AS total
        FROM totals
      )
      SELECT CEIL(100.0 * rank / total)::int AS percent FROM ranked WHERE "userId" = ${userId}::uuid
    `;
    return row?.percent ?? null;
  }
}

/** Las 7 celdas del `WeekStrip`, de lunes a domingo. */
function toWeek({ today, activity }: StreakSnapshot): WeekDay[] {
  const maxVolume = Math.max(
    0,
    ...[...activity]
      .filter(([date]) => date > addDays(today, -intensityDays) && date <= today)
      .map(([, day]) => day.volumeKg),
  );
  const monday = weekStart(today);
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index);
    const day = activity.get(date);
    const isToday = date === today;
    if (day?.state === 'trained') {
      const share = maxVolume > 0 ? day.volumeKg / maxVolume : 0;
      return {
        date,
        state: 'trained',
        intensity: Math.min(1, Math.max(minIntensity, share)),
        isToday,
      };
    }
    // Hoy sin entrenar y los días que faltan todavía no tienen estado.
    const state = date < today ? (day?.state ?? 'rest') : null;
    return { date, state, intensity: 0, isToday };
  });
}
