import { Injectable } from '@nestjs/common';
import {
  addDays,
  leaderboardMetricPeriods,
  leaderboardMetrics,
  localDate,
  weekStart,
} from '@forge/shared';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { scoresSql } from './leaderboard.sql';

/** La semana de Ligas cierra el domingo a las 23:59 de Buenos Aires, que no cambia de horario. */
const closingTimeZone = 'America/Argentina/Buenos_Aires';
const closingTime = 'T23:59:00.000-03:00';
const keepDays = 8 * 7;
const jobLock = 23;

export type LeaderboardJobResult = { takenAt: string; rows: number; skipped: boolean };

@Injectable()
export class LeaderboardJobService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Guarda los rankings de la última semana cerrada. Se puede llamar cada hora: si ya están, no hace
   * nada, y si una llamada falla la siguiente los guarda con lo que valían al cierre. La excepción es
   * la racha y el ELO, que no tienen historia: valen lo que valen al correr.
   */
  async run(now: Date = new Date()): Promise<LeaderboardJobResult> {
    const { monday, takenAt } = lastClosedWeek(now);
    const at = Prisma.sql`(${takenAt.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;
    const rows = await this.prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${jobLock})`;
        if (await tx.leaderboardSnapshot.findFirst({ where: { takenAt }, select: { id: true } })) {
          return null;
        }
        let inserted = 0;
        for (const metric of leaderboardMetrics) {
          for (const period of leaderboardMetricPeriods[metric]) {
            // La racha se evalúa ahora: con la hora del cierre, una corrida tardía la daría por vieja.
            const asOf = metric === 'streak' ? now : takenAt;
            const members = Prisma.sql`TRUE`;
            inserted += await tx.$executeRaw`
              WITH ${scoresSql({ metric, period, members, asOf, monday })}
              INSERT INTO "LeaderboardSnapshot"
                (id, metric, scope, period, "userId", rank, value, "takenAt")
              SELECT gen_random_uuid(), ${metric}::"LeaderboardMetric", 'world',
                ${period}::"LeaderboardPeriod", "userId", RANK() OVER (ORDER BY value DESC),
                value, ${at}
              FROM scores
            `;
          }
        }
        await tx.leaderboardSnapshot.deleteMany({
          where: { takenAt: { lt: new Date(takenAt.getTime() - keepDays * 86_400_000) } },
        });
        return inserted;
      },
      { timeout: 45_000 },
    );
    return { takenAt: takenAt.toISOString(), rows: rows ?? 0, skipped: rows === null };
  }
}

/** La última semana que ya cerró: su lunes y el momento del cierre. */
export function lastClosedWeek(now: Date): { monday: string; takenAt: Date } {
  const monday = weekStart(localDate(now, closingTimeZone));
  const closing = (from: string) => new Date(`${addDays(from, 6)}${closingTime}`);
  const closed = closing(monday) <= now ? monday : addDays(monday, -7);
  return { monday: closed, takenAt: closing(closed) };
}
