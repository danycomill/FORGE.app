import {
  trainedDayMinDurationSec,
  type LeaderboardMetric,
  type LeaderboardPeriod,
} from '@forge/shared';
import { Prisma } from '../../generated/prisma/client';

/** Ejercicios de cada métrica, por su slug del catálogo. */
const lifts = { bench: 'press-banca', squat: 'sentadilla', deadlift: 'peso-muerto' } as const;
const cameraExercises = {
  camera_pushups: 'flexiones',
  camera_squats: 'sentadillas',
} as const;

export type ScoreParams = {
  metric: LeaderboardMetric;
  period: LeaderboardPeriod;
  /** Condición sobre `"User" u`: quiénes compiten. */
  members: Prisma.Sql;
  /** Momento del ranking: nada posterior cuenta. */
  asOf: Date;
  /** Lunes de la semana. Sin él, la semana en curso de cada atleta en su zona horaria. */
  monday?: string;
};

/**
 * CTEs `members` y `scores ("userId", value)` con las reglas de docs/05-reglas.md §5. Los `DateTime`
 * de Prisma son `timestamp` en UTC, y por eso se convierten al comparar con la hora local.
 */
export function scoresSql({ metric, period, members, asOf, monday }: ScoreParams): Prisma.Sql {
  const at = asOf.toISOString();
  const week = monday
    ? Prisma.sql`${monday}::date::timestamp`
    : Prisma.sql`date_trunc('week', ${at}::timestamptz AT TIME ZONE u.timezone)`;
  return Prisma.sql`
    members AS (
      SELECT u.id, u.timezone,
        (${week} AT TIME ZONE u.timezone) AT TIME ZONE 'UTC' AS "weekFrom",
        ((${week} + INTERVAL '7 days') AT TIME ZONE u.timezone) AT TIME ZONE 'UTC' AS "weekTo"
      FROM "User" u
      WHERE ${members}
    ), scores AS (${scoreQuery(metric, period, at)})`;
}

function scoreQuery(metric: LeaderboardMetric, period: LeaderboardPeriod, at: string): Prisma.Sql {
  const until = Prisma.sql`(${at}::timestamptz AT TIME ZONE 'UTC')`;
  const inPeriod = (column: Prisma.Sql) =>
    period === 'week'
      ? Prisma.sql`${column} >= m."weekFrom" AND ${column} < m."weekTo" AND ${column} <= ${until}`
      : Prisma.sql`${column} <= ${until}`;
  const verified = Prisma.sql`s.verified AND s.status = 'finished'`;
  const inSession = Prisma.sql`${verified} AND ${inPeriod(Prisma.sql`s."startedAt"`)}`;

  /** El peso máximo de cada básico. */
  const bestLifts = (slugs: readonly string[]) => Prisma.sql`
    SELECT s."userId", ws."exerciseId", MAX(ws."weightKg") AS value
    FROM "WorkoutSet" ws
    JOIN "Exercise" e ON e.id = ws."exerciseId" AND e.slug IN (${Prisma.join(slugs)})
    JOIN "WorkoutSession" s ON s.id = ws."sessionId"
    JOIN members m ON m.id = s."userId"
    WHERE ws."completedAt" IS NOT NULL AND ws.reps >= 1 AND ws."weightKg" > 0 AND ${inSession}
    GROUP BY s."userId", ws."exerciseId"`;

  switch (metric) {
    case 'streak':
      // Sin evaluar hace días no se sabe si la racha sigue: no aparece hasta que corra el job.
      return Prisma.sql`
        SELECT st."userId", st."streakDays"::numeric AS value
        FROM "UserStats" st
        JOIN members m ON m.id = st."userId"
        WHERE st."streakDays" > 0
          AND COALESCE(st."lastEvaluatedOn", st."streakStartedOn")
            >= (${at}::timestamptz AT TIME ZONE m.timezone)::date - 2
          AND EXISTS (
            SELECT 1 FROM "WorkoutSession" s
            WHERE s."userId" = st."userId" AND ${verified}
              AND s."startedAt"
                >= (st."streakStartedOn"::timestamp AT TIME ZONE m.timezone) AT TIME ZONE 'UTC'
          )`;
    case 'weekly_volume':
      return Prisma.sql`
        SELECT s."userId", SUM(s."volumeKg") AS value
        FROM "WorkoutSession" s
        JOIN members m ON m.id = s."userId"
        WHERE ${inSession}
        GROUP BY s."userId"
        HAVING SUM(s."volumeKg") > 0`;
    case 'weekly_attendance':
      return Prisma.sql`
        SELECT s."userId",
          COUNT(DISTINCT (s."startedAt" AT TIME ZONE 'UTC' AT TIME ZONE m.timezone)::date)::numeric
            AS value
        FROM "WorkoutSession" s
        JOIN members m ON m.id = s."userId"
        WHERE ${inSession} AND s."durationSec" >= ${trainedDayMinDurationSec}
        GROUP BY s."userId"`;
    case 'bench':
    case 'squat':
    case 'deadlift':
      return Prisma.sql`SELECT "userId", value FROM (${bestLifts([lifts[metric]])}) best`;
    case 'total':
      return Prisma.sql`
        SELECT "userId", SUM(value) AS value
        FROM (${bestLifts(Object.values(lifts))}) best
        GROUP BY "userId"
        HAVING COUNT(*) = 3`;
    case 'camera_pushups':
    case 'camera_squats':
      return Prisma.sql`
        SELECT a."userId", MAX(a.reps)::numeric AS value
        FROM "DuelAttempt" a
        JOIN "Exercise" e ON e.id = a."exerciseId" AND e.slug = ${cameraExercises[metric]}
        JOIN members m ON m.id = a."userId"
        WHERE NOT a.flagged AND a.reps > 0 AND ${inPeriod(Prisma.sql`a."createdAt"`)}
        GROUP BY a."userId"`;
    case 'duel_elo':
      return Prisma.sql`
        SELECT r."userId", MAX(r.elo)::numeric AS value
        FROM "Rating" r
        JOIN members m ON m.id = r."userId"
        WHERE r.wins + r.losses > 0
        GROUP BY r."userId"`;
  }
}
