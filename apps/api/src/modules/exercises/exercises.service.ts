import { Injectable } from '@nestjs/common';
import type { ExerciseHistory, ExercisesQuery, ExercisesResponse } from '@forge/shared';
import { notFound } from '../../common/errors';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { RecordsService } from '../workouts/records.service';
import { setOrder } from '../workouts/workout.mapper';
import { toExercise } from './exercise.mapper';

/** Sin mayúsculas ni acentos: "elevacion" encuentra "Elevación". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

@Injectable()
export class ExercisesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly records: RecordsService,
  ) {}

  /** Catálogo con filtros. Son unos 90 ejercicios: la búsqueda por texto se hace en memoria. */
  async list(query: ExercisesQuery): Promise<ExercisesResponse> {
    const rows = await this.prisma.exercise.findMany({
      where: {
        muscleGroup: query.muscleGroup,
        equipment: query.equipment,
        poseSupported: query.poseSupported,
      },
    });
    const needle = query.query ? normalize(query.query) : '';
    const items = rows
      .filter(
        (row) =>
          !needle ||
          normalize(row.name).includes(needle) ||
          row.slug.includes(needle.replace(/\s+/g, '-')),
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    return { items: items.map(toExercise) };
  }

  /** Columna "Anterior" y Modo Fantasma (T-11): la última sesión con el ejercicio y las mejores marcas. */
  async history(userId: string, exerciseId: string): Promise<ExerciseHistory> {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id: exerciseId },
      select: { id: true },
    });
    if (!exercise) throw notFound('No encontramos ese ejercicio.');

    const doneSets = {
      exerciseId,
      completedAt: { not: null },
    } satisfies Prisma.WorkoutSetWhereInput;
    const last = await this.prisma.workoutSession.findFirst({
      where: { userId, status: 'finished', sets: { some: doneSets } },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      select: {
        startedAt: true,
        sets: {
          where: doneSets,
          orderBy: setOrder,
          select: { weightKg: true, reps: true, durationSec: true },
        },
      },
    });
    const marks = (await this.records.currentMarks(userId, [exerciseId])).get(exerciseId) ?? {};

    return {
      exerciseId,
      lastPerformedAt: last?.startedAt.toISOString() ?? null,
      lastSets: (last?.sets ?? []).map((set) => ({
        weightKg: set.weightKg === null ? null : set.weightKg.toNumber(),
        reps: set.reps,
        durationSec: set.durationSec,
      })),
      best: {
        maxWeightKg: marks.max_weight ?? null,
        est1rmKg: marks.est_1rm ?? null,
        maxReps: marks.max_reps ?? null,
      },
    };
  }
}
