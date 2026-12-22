import { ForbiddenException, Injectable } from '@nestjs/common';
import {
  errorCodes,
  routineErrorCodes,
  type PaginationQuery,
  type PublishRoutineRequest,
  type PublishRoutineResponse,
  type Routine,
  type RoutineList,
  type SaveRoutineRequest,
} from '@forge/shared';
import { decodeCursor, encodeCursor } from '../../common/cursor';
import { conflict, notFound } from '../../common/errors';
import type { Prisma, Routine as RoutineRow } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  routineInclude,
  routineSummaryInclude,
  toRoutine,
  toRoutineSummary,
} from './routine.mapper';

type Db = Prisma.TransactionClient;

const routineNotFound = () => notFound('No encontramos esa rutina.');

/** El orden de la lista es el orden de la rutina. */
const toRows = (items: SaveRoutineRequest['items']) =>
  items.map((item, order) => ({
    order,
    exerciseId: item.exerciseId,
    targetSets: item.targetSets,
    targetReps: item.targetReps,
    notes: item.notes || null,
  }));

@Injectable()
export class RoutinesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, input: SaveRoutineRequest): Promise<Routine> {
    return this.prisma.$transaction(async (tx) => {
      await this.assertExercises(tx, input);
      const routine = await tx.routine.create({
        data: {
          authorId: userId,
          title: input.title,
          description: input.description || null,
          exercises: { create: toRows(input.items) },
        },
        include: routineInclude,
      });
      return toRoutine(routine);
    });
  }

  async get(userId: string, routineId: string): Promise<Routine> {
    const routine = await this.prisma.routine.findFirst({
      where: { id: routineId, OR: [{ authorId: userId }, { isPublic: true }] },
      include: routineInclude,
    });
    if (!routine) throw routineNotFound();
    return toRoutine(routine);
  }

  /** Reemplaza la rutina entera. Las copias que ya hicieron otros no cambian. */
  async update(userId: string, routineId: string, input: SaveRoutineRequest): Promise<Routine> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockOwn(tx, userId, routineId);
      await this.assertExercises(tx, input);
      await tx.routineExercise.deleteMany({ where: { routineId } });
      const routine = await tx.routine.update({
        where: { id: routineId },
        data: {
          title: input.title,
          description: input.description || null,
          exercises: { create: toRows(input.items) },
        },
        include: routineInclude,
      });
      return toRoutine(routine);
    });
  }

  /** Borra la rutina y, en cascada, sus posts. Las copias y los entrenos hechos con ella quedan. */
  async remove(userId: string, routineId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.lockOwn(tx, userId, routineId);
      await tx.routine.delete({ where: { id: routineId } });
    });
  }

  /** La hace pública y crea el post. Si ya tiene post devuelve ese: un doble toque no publica dos. */
  async publish(
    userId: string,
    routineId: string,
    input: PublishRoutineRequest,
  ): Promise<PublishRoutineResponse> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockOwn(tx, userId, routineId);
      const routine = await tx.routine.update({
        where: { id: routineId },
        data: { isPublic: true },
        include: routineInclude,
      });
      const post =
        (await tx.post.findFirst({
          where: { routineId, type: 'routine' },
          select: { id: true },
        })) ??
        (await tx.post.create({
          data: { authorId: userId, type: 'routine', routineId, text: input.text || null },
          select: { id: true },
        }));
      return { routine: toRoutine(routine), postId: post.id };
    });
  }

  /**
   * Guarda una rutina pública ajena en "mis rutinas" y suma 1 al contador del original. Si ya la
   * tengo guardada devuelve mi copia, sin sumar: el contador no se infla repitiendo el pedido.
   */
  async copy(userId: string, routineId: string): Promise<Routine> {
    return this.prisma.$transaction(async (tx) => {
      const source = await this.lockVisible(tx, userId, routineId);
      if (source.authorId === userId) {
        throw conflict(routineErrorCodes.ownRoutine, 'Esta rutina ya es tuya.');
      }
      const existing = await tx.routine.findFirst({
        where: { authorId: userId, copiedFromId: routineId },
        include: routineInclude,
      });
      if (existing) return toRoutine(existing);

      const items = await tx.routineExercise.findMany({ where: { routineId } });
      const copy = await tx.routine.create({
        data: {
          authorId: userId,
          title: source.title,
          description: source.description,
          copiedFromId: routineId,
          exercises: {
            create: items.map(({ order, exerciseId, targetSets, targetReps, notes }) => ({
              order,
              exerciseId,
              targetSets,
              targetReps,
              notes,
            })),
          },
        },
        include: routineInclude,
      });
      await tx.routine.update({
        where: { id: routineId },
        // Que la copien no es editarla: se conserva su fecha de edición.
        data: { copiesCount: { increment: 1 }, updatedAt: source.updatedAt },
      });
      return toRoutine(copy);
    });
  }

  /**
   * Rutinas de un autor, de la más nueva a la más vieja. Con `publicOnly`, solo las publicadas:
   * es lo que muestra su perfil, también a él.
   */
  async list(
    authorId: string,
    query: PaginationQuery,
    { publicOnly }: { publicOnly: boolean },
  ): Promise<RoutineList> {
    const author = await this.prisma.user.findUnique({
      where: { id: authorId },
      select: { id: true },
    });
    if (!author) throw notFound('No encontramos ese usuario.');

    const cursor = query.cursor ? decodeCursor(query.cursor) : null;
    const rows = await this.prisma.routine.findMany({
      where: {
        authorId,
        ...(publicOnly ? { isPublic: true } : {}),
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.at } },
                { createdAt: cursor.at, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      include: routineSummaryInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });

    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: page.map(toRoutineSummary),
      nextCursor:
        rows.length > query.limit && last
          ? encodeCursor({ at: last.createdAt, id: last.id })
          : null,
    };
  }

  /** Bloquea la rutina hasta el fin de la transacción. Una privada ajena responde como si no existiera. */
  private async lockVisible(tx: Db, userId: string, routineId: string): Promise<RoutineRow> {
    await tx.$queryRaw`SELECT 1 FROM "Routine" WHERE id = ${routineId}::uuid FOR UPDATE`;
    const routine = await tx.routine.findUnique({ where: { id: routineId } });
    if (!routine || (routine.authorId !== userId && !routine.isPublic)) throw routineNotFound();
    return routine;
  }

  /** Como `lockVisible`, y además exige ser el autor. */
  private async lockOwn(tx: Db, userId: string, routineId: string): Promise<void> {
    const routine = await this.lockVisible(tx, userId, routineId);
    if (routine.authorId !== userId) {
      throw new ForbiddenException({
        error: { code: errorCodes.forbidden, message: 'Solo el autor puede cambiar esta rutina.' },
      });
    }
  }

  private async assertExercises(tx: Db, input: SaveRoutineRequest): Promise<void> {
    const ids = [...new Set(input.items.map((item) => item.exerciseId))];
    const found = await tx.exercise.count({ where: { id: { in: ids } } });
    if (found !== ids.length) throw notFound('No encontramos alguno de los ejercicios.');
  }
}
