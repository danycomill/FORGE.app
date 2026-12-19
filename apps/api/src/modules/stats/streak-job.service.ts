import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StreakService } from './streak.service';

/** Usuarios por corrida, para no pasar el tiempo máximo de una función de Vercel. */
const batchSize = 200;

export type StreakJobResult = { evaluated: number; failed: number; hasMore: boolean };

@Injectable()
export class StreakJobService {
  private readonly logger = new Logger(StreakJobService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly streaks: StreakService,
  ) {}

  /**
   * Evalúa a quienes tienen días cerrados pendientes en su zona horaria. Corre cada hora y es
   * idempotente: quien ya está al día no aparece, y si uno falla los demás siguen.
   */
  async run(now: Date = new Date()): Promise<StreakJobResult> {
    const pending = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT u.id
      FROM "User" u
      LEFT JOIN "UserStats" s ON s."userId" = u.id
      WHERE (
        s."streakStartedOn" IS NOT NULL
        AND s."lastEvaluatedOn"
          < (${now.toISOString()}::timestamptz AT TIME ZONE u.timezone)::date - 1
      ) OR EXISTS (
        SELECT 1 FROM "DailyActivity" d
        WHERE d."userId" = u.id
          AND d.state = 'trained'
          AND (s."lastEvaluatedOn" IS NULL OR d.date > s."lastEvaluatedOn")
      )
      ORDER BY s."lastEvaluatedOn" ASC NULLS FIRST, s."updatedAt" ASC
      LIMIT ${batchSize + 1}
    `;

    let evaluated = 0;
    let failed = 0;
    for (const { id } of pending.slice(0, batchSize)) {
      try {
        await this.streaks.evaluate(id, now);
        evaluated += 1;
      } catch (error) {
        failed += 1;
        this.logger.error({ err: error, userId: id }, 'No se pudo evaluar la racha');
      }
    }
    return { evaluated, failed, hasMore: pending.length > batchSize };
  }
}
