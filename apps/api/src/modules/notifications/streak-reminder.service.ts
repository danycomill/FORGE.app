import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StreakService } from '../stats/streak.service';
import { NotificationsService } from './notifications.service';

/** Desde las 19 hasta las 22 en la hora de cada persona: todavía hay tiempo de entrenar. */
const fromHour = 19;
const untilHour = 22;
const batchSize = 100;

export type StreakReminderResult = { reminded: number; failed: number };

/** "Tu racha está en riesgo hoy" (T-25): solo si no entrenar hoy la corta o gasta un escudo. */
@Injectable()
export class StreakReminderService {
  private readonly logger = new Logger(StreakReminderService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly streaks: StreakService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Se puede correr las veces que haga falta: avisa una sola vez por día. */
  async run(now: Date = new Date()): Promise<StreakReminderResult> {
    const result = { reminded: 0, failed: 0 };
    let after = '00000000-0000-0000-0000-000000000000';
    for (;;) {
      const users = await this.candidates(now, after);
      for (const { id } of users) {
        try {
          const { today, atRisk } = await this.streaks.evaluate(id, now);
          if (atRisk && (await this.notifications.streakAtRisk(id, today))) result.reminded += 1;
        } catch (error) {
          result.failed += 1;
          this.logger.error({ err: error, userId: id }, 'No se pudo avisar de la racha');
        }
      }
      const last = users.at(-1);
      if (!last || users.length < batchSize) return result;
      after = last.id;
    }
  }

  /** Con racha, en horario, sin entrenar hoy y sin aviso todavía. */
  private candidates(now: Date, after: string): Promise<{ id: string }[]> {
    return this.prisma.$queryRaw<{ id: string }[]>`
      SELECT u.id
      FROM "User" u
      JOIN "UserStats" s ON s."userId" = u.id AND s."streakStartedOn" IS NOT NULL
      CROSS JOIN LATERAL (SELECT ${now.toISOString()}::timestamptz AT TIME ZONE u.timezone AS at) l
      WHERE u.id > ${after}::uuid
        AND EXTRACT(HOUR FROM l.at) >= ${fromHour} AND EXTRACT(HOUR FROM l.at) < ${untilHour}
        AND NOT EXISTS (
          SELECT 1 FROM "DailyActivity" d
          WHERE d."userId" = u.id AND d.date = l.at::date AND d.state = 'trained'
        )
        AND NOT EXISTS (
          SELECT 1 FROM "Notification" n
          WHERE n."userId" = u.id AND n."groupKey" = 'streak:' || TO_CHAR(l.at, 'YYYY-MM-DD')
        )
      ORDER BY u.id
      LIMIT ${batchSize}
    `;
  }
}
