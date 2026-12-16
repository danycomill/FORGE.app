import { Injectable } from '@nestjs/common';
import { recordTypes, type MyRecordsResponse, type RecordMarks } from '@forge/shared';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { toExercise } from '../exercises/exercise.mapper';
import { toPersonalRecord } from './workout.mapper';

/** Récords personales (docs/05-reglas.md §3). La marca vigente es la mayor de cada tipo. */
@Injectable()
export class RecordsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Marcas vigentes por ejercicio. Dentro de una transacción, pasar su cliente como `db`. */
  async currentMarks(
    userId: string,
    exerciseIds: readonly string[],
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<Map<string, RecordMarks>> {
    const marks = new Map<string, RecordMarks>();
    if (exerciseIds.length === 0) return marks;

    const rows = await db.personalRecord.groupBy({
      by: ['exerciseId', 'type'],
      where: { userId, exerciseId: { in: [...exerciseIds] } },
      _max: { value: true },
    });
    for (const row of rows) {
      if (row._max.value === null) continue;
      marks.set(row.exerciseId, {
        ...marks.get(row.exerciseId),
        [row.type]: row._max.value.toNumber(),
      });
    }
    return marks;
  }

  /** `GET /me/records`: la marca vigente de cada ejercicio y tipo, ordenada por ejercicio. */
  async myRecords(userId: string): Promise<MyRecordsResponse> {
    const rows = await this.prisma.personalRecord.findMany({
      where: { userId },
      orderBy: [{ value: 'desc' }, { achievedAt: 'desc' }],
      include: { exercise: true },
    });

    const seen = new Set<string>();
    const current = rows.filter((row) => {
      const key = `${row.exerciseId}:${row.type}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    current.sort(
      (a, b) =>
        a.exercise.name.localeCompare(b.exercise.name, 'es') ||
        recordTypes.indexOf(a.type) - recordTypes.indexOf(b.type),
    );

    const exercises = new Map(current.map((row) => [row.exercise.id, row.exercise]));
    return {
      items: current.map(toPersonalRecord),
      exercises: [...exercises.values()].map(toExercise),
    };
  }
}
