import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  apiErrorSchema,
  authResponseSchema,
  exerciseHistorySchema,
  exercisesResponseSchema,
  finishWorkoutResponseSchema,
  myRecordsResponseSchema,
  workoutListSchema,
  workoutSchema,
  workoutSetSchema,
  workoutShareSchema,
  type FinishWorkoutResponse,
  type Workout,
  type WorkoutSet,
} from '@forge/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';

// Usan el Postgres real con las migraciones aplicadas, igual que auth.e2e.test.ts. Corren en serie
// (maxWorkers: 1 en package.json) porque cada test vacía las tablas.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL ??= 'postgresql://forge:forge@localhost:5432/forge';
process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-'.padEnd(40, 'x');

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

/** Ejercicios propios del test: la base de CI no tiene el seed. Se borran al final. */
const testExercises = {
  bench: {
    slug: 'prueba-press-banca',
    name: 'Press de banca (prueba)',
    muscleGroup: 'chest',
    equipment: 'barbell',
    trackingType: 'weight_reps',
    poseSupported: false,
  },
  pullUps: {
    slug: 'prueba-dominadas',
    name: 'Dominadas (prueba)',
    muscleGroup: 'back',
    equipment: 'bodyweight',
    trackingType: 'reps',
    poseSupported: true,
  },
  plank: {
    slug: 'prueba-plancha',
    name: 'Plancha (prueba)',
    muscleGroup: 'core',
    equipment: 'bodyweight',
    trackingType: 'time',
    poseSupported: false,
  },
  lateral: {
    slug: 'prueba-elevacion-lateral',
    name: 'Elevación lateral (prueba)',
    muscleGroup: 'shoulders',
    equipment: 'dumbbell',
    trackingType: 'weight_reps',
    poseSupported: false,
  },
} as const;

type ExerciseKey = keyof typeof testExercises;

type SetInput = {
  exercise: ExerciseKey;
  weightKg?: number;
  reps?: number;
  durationSec?: number;
  /** Marcada con ✓. Por defecto sí. */
  done?: boolean;
};

describe('Entrenos', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const ids = {} as Record<ExerciseKey, string>;
  // Cada test sale de una IP distinta: así no comparten el rate limit de la API ni el de registro.
  let ip = '';
  let testNumber = 0;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    for (const [key, data] of Object.entries(testExercises) as [
      ExerciseKey,
      (typeof testExercises)[ExerciseKey],
    ][]) {
      const row = await prisma.exercise.upsert({
        where: { slug: data.slug },
        create: data,
        update: data,
      });
      ids[key] = row.id;
    }
  });

  beforeEach(async () => {
    testNumber += 1;
    ip = `10.9.${testNumber}.1`;
    await prisma.$executeRawUnsafe(
      'TRUNCATE "AuthAttempt", "RefreshToken", "User" RESTART IDENTITY CASCADE',
    );
  });

  afterAll(async () => {
    await prisma.$executeRawUnsafe(
      'TRUNCATE "AuthAttempt", "RefreshToken", "User" RESTART IDENTITY CASCADE',
    );
    await prisma.exercise.deleteMany({
      where: { slug: { in: Object.values(testExercises).map((e) => e.slug) } },
    });
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  /** Pedidos con el token de un usuario. */
  function as(token: string) {
    const auth = (req: request.Test) =>
      req.set('Authorization', `Bearer ${token}`).set('X-Forwarded-For', ip);
    return {
      get: (url: string) => auth(http().get(url)),
      post: (url: string, body: object = {}) => auth(http().post(url)).send(body),
      put: (url: string, body: object) => auth(http().put(url)).send(body),
      delete: (url: string) => auth(http().delete(url)),
    };
  }

  async function signUp(username: string): Promise<{ token: string; userId: string }> {
    const res = await http()
      .post('/auth/register')
      .set('X-Forwarded-For', ip)
      .send({
        email: `${username}@example.com`,
        password: 'una-clave-segura',
        username,
        displayName: username,
      })
      .expect(201);
    const { user, tokens } = authResponseSchema.parse(res.body);
    return { token: tokens.accessToken, userId: user.id };
  }

  function errorCode(body: unknown): string {
    return apiErrorSchema.parse(body).error.code;
  }

  async function startWorkout(token: string, body: object = {}): Promise<Workout> {
    const res = await as(token).post('/workouts', body).expect(201);
    return workoutSchema.parse(res.body);
  }

  async function putSet(
    token: string,
    workoutId: string,
    order: number,
    input: SetInput,
    clientId: string = randomUUID(),
  ): Promise<WorkoutSet> {
    const res = await as(token)
      .put(`/workouts/${workoutId}/sets/${clientId}`, {
        exerciseId: ids[input.exercise],
        order,
        weightKg: input.weightKg ?? null,
        reps: input.reps ?? null,
        durationSec: input.durationSec ?? null,
        completedAt: input.done === false ? null : new Date().toISOString(),
      })
      .expect(200);
    return workoutSetSchema.parse(res.body);
  }

  async function finish(
    token: string,
    workoutId: string,
    body: object = {},
  ): Promise<FinishWorkoutResponse> {
    const res = await as(token).post(`/workouts/${workoutId}/finish`, body).expect(200);
    return finishWorkoutResponseSchema.parse(res.body);
  }

  async function getWorkout(token: string, workoutId: string): Promise<Workout> {
    const res = await as(token).get(`/workouts/${workoutId}`).expect(200);
    return workoutSchema.parse(res.body);
  }

  /** Mueve el inicio hacia atrás: para que cuente como día entrenado o para ordenar listas. */
  async function moveStart(workoutId: string, minutesAgo: number): Promise<void> {
    await prisma.workoutSession.update({
      where: { id: workoutId },
      data: { startedAt: new Date(Date.now() - minutesAgo * 60_000) },
    });
  }

  describe('empezar', () => {
    it('crea el entreno con un título según la hora y no deja tener dos en curso', async () => {
      const ana = await signUp('ana');
      const workout = await startWorkout(ana.token);
      expect(workout).toMatchObject({
        userId: ana.userId,
        status: 'active',
        volumeKg: 0,
        setsCount: 0,
        prCount: 0,
        verified: false,
        sets: [],
      });
      expect(workout.title).toMatch(/^Entreno de la (mañana|tarde|noche)$/);

      const active = await as(ana.token).get('/workouts/active').expect(200);
      expect(workoutSchema.parse(active.body).id).toBe(workout.id);

      const again = await as(ana.token).post('/workouts').expect(409);
      expect(errorCode(again.body)).toBe('WORKOUT_ALREADY_ACTIVE');
    });

    it('sin entreno en curso, GET /workouts/active responde 404 NO_ACTIVE_WORKOUT', async () => {
      const ana = await signUp('ana');
      const res = await as(ana.token).get('/workouts/active').expect(404);
      expect(errorCode(res.body)).toBe('NO_ACTIVE_WORKOUT');
    });

    it('toma el título de la rutina y valida que la rutina y el gym existan', async () => {
      const ana = await signUp('ana');
      const missingGym = await as(ana.token).post('/workouts', { gymId: randomUUID() }).expect(404);
      expect(errorCode(missingGym.body)).toBe('NOT_FOUND');
      await as(ana.token).post('/workouts', { routineId: randomUUID() }).expect(404);

      const routine = await prisma.routine.create({
        data: { authorId: ana.userId, title: 'Push · Pecho, hombro y tríceps' },
      });
      const workout = await startWorkout(ana.token, { routineId: routine.id });
      expect(workout).toMatchObject({
        routineId: routine.id,
        title: 'Push · Pecho, hombro y tríceps',
      });
    });
  });

  describe('series', () => {
    it('reenviar la misma serie (mismo clientId) no la duplica', async () => {
      const ana = await signUp('ana');
      const { id } = await startWorkout(ana.token);
      const clientId = randomUUID();

      await putSet(ana.token, id, 0, { exercise: 'bench', weightKg: 60, reps: 10 }, clientId);
      await putSet(ana.token, id, 0, { exercise: 'bench', weightKg: 60, reps: 10 }, clientId);
      const edited = await putSet(
        ana.token,
        id,
        0,
        { exercise: 'bench', weightKg: 60, reps: 12 },
        clientId,
      );

      expect(edited).toMatchObject({ clientId, reps: 12 });
      expect(await prisma.workoutSet.count({ where: { sessionId: id } })).toBe(1);
      expect(await getWorkout(ana.token, id)).toMatchObject({ setsCount: 1, volumeKg: 720 });
    });

    it('borrar una serie la saca y recalcula; borrarla de nuevo no es error', async () => {
      const ana = await signUp('ana');
      const { id } = await startWorkout(ana.token);
      await putSet(ana.token, id, 0, { exercise: 'bench', weightKg: 60, reps: 10 });
      const second = await putSet(ana.token, id, 1, { exercise: 'bench', weightKg: 70, reps: 5 });

      await as(ana.token).delete(`/workouts/${id}/sets/${second.clientId}`).expect(204);
      await as(ana.token).delete(`/workouts/${id}/sets/${second.clientId}`).expect(204);

      expect(await getWorkout(ana.token, id)).toMatchObject({ setsCount: 1, volumeKg: 600 });
    });

    it('no deja usar el clientId de una serie de otro entreno', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const anaWorkout = await startWorkout(ana.token);
      const clientId = randomUUID();
      await putSet(
        ana.token,
        anaWorkout.id,
        0,
        { exercise: 'bench', weightKg: 60, reps: 10 },
        clientId,
      );

      const betoWorkout = await startWorkout(beto.token);
      const res = await as(beto.token)
        .put(`/workouts/${betoWorkout.id}/sets/${clientId}`, {
          exerciseId: ids.bench,
          order: 0,
          weightKg: 100,
          reps: 1,
        })
        .expect(409);
      expect(errorCode(res.body)).toBe('SET_ID_TAKEN');

      const anaSet = await prisma.workoutSet.findUniqueOrThrow({ where: { id: clientId } });
      expect(anaSet.weightKg?.toNumber()).toBe(60);
    });
  });

  describe('terminar', () => {
    it('calcula volumen, series y récords, y guarda actividad y post en la misma transacción', async () => {
      const ana = await signUp('ana');
      const { id } = await startWorkout(ana.token);
      await putSet(ana.token, id, 0, { exercise: 'bench', weightKg: 60, reps: 10 });
      await putSet(ana.token, id, 1, { exercise: 'bench', weightKg: 60, reps: 10 });
      await putSet(ana.token, id, 2, { exercise: 'bench', weightKg: 62.5, reps: 8 });
      // Sin marcar: no cuenta para volumen ni récords aunque sea más pesada.
      await putSet(ana.token, id, 3, { exercise: 'bench', weightKg: 100, reps: 1, done: false });
      await putSet(ana.token, id, 4, { exercise: 'pullUps', reps: 8 });
      await putSet(ana.token, id, 5, { exercise: 'pullUps', reps: 10 });
      await putSet(ana.token, id, 6, { exercise: 'plank', durationSec: 60 });
      await moveStart(id, 30);

      const { workout, newRecords, postId } = await finish(ana.token, id, {
        title: 'Pecho y espalda',
        text: 'Buen día',
      });

      expect(workout).toMatchObject({
        status: 'finished',
        title: 'Pecho y espalda',
        volumeKg: 1700,
        setsCount: 6,
        prCount: 4,
      });
      expect(workout.durationSec).toBeGreaterThanOrEqual(30 * 60);
      expect(workout.sets.map((set) => set.isPR)).toEqual([
        true, // la primera marca de un ejercicio es PR
        false, // igualarla no
        true,
        true,
        true,
        false, // por tiempo: sin récords
      ]);
      // La serie de 100 kg sin marcar no queda en el entreno terminado.
      expect(workout.sets).toHaveLength(6);
      // Lo que responde al terminar es lo que quedó guardado.
      expect(workout).toEqual(await getWorkout(ana.token, id));
      expect(await prisma.workoutSet.count({ where: { sessionId: id } })).toBe(6);
      expect(newRecords).toEqual([
        { exerciseId: ids.bench, type: 'max_weight', value: 62.5, previousValue: null },
        { exerciseId: ids.bench, type: 'est_1rm', value: 80, previousValue: null },
        { exerciseId: ids.pullUps, type: 'max_reps', value: 10, previousValue: null },
      ]);

      // Cada récord queda con la serie que lo logró, que no es siempre la misma.
      const records = await prisma.personalRecord.findMany({ where: { userId: ana.userId } });
      const completedAt = (order: number) =>
        workout.sets.find((set) => set.order === order)?.completedAt;
      expect(
        records
          .map((record) => ({
            type: record.type,
            weightKg: record.weightKg?.toNumber() ?? null,
            reps: record.reps,
            sessionId: record.sessionId,
            achievedAt: record.achievedAt.toISOString(),
          }))
          .sort((a, b) => a.type.localeCompare(b.type)),
      ).toEqual([
        { type: 'est_1rm', weightKg: 60, reps: 10, sessionId: id, achievedAt: completedAt(0) },
        { type: 'max_reps', weightKg: null, reps: 10, sessionId: id, achievedAt: completedAt(5) },
        { type: 'max_weight', weightKg: 62.5, reps: 8, sessionId: id, achievedAt: completedAt(2) },
      ]);
      const [activity] = await prisma.dailyActivity.findMany({ where: { userId: ana.userId } });
      expect(activity).toMatchObject({ sessions: 1, state: 'trained', verified: false });
      expect(activity?.volumeKg.toNumber()).toBe(1700);
      const post = await prisma.post.findFirstOrThrow({ where: { workoutSessionId: id } });
      expect(post).toMatchObject({
        id: postId,
        authorId: ana.userId,
        type: 'workout',
        text: 'Buen día',
      });
    });

    it('igualar una marca no es récord y superarla sí, contra la marca anterior', async () => {
      const ana = await signUp('ana');
      const first = await startWorkout(ana.token);
      await putSet(ana.token, first.id, 0, { exercise: 'bench', weightKg: 60, reps: 10 });
      await putSet(ana.token, first.id, 1, { exercise: 'bench', weightKg: 62.5, reps: 8 });
      await putSet(ana.token, first.id, 2, { exercise: 'pullUps', reps: 10 });
      await finish(ana.token, first.id, { publish: false });

      const second = await startWorkout(ana.token);
      const tie = await putSet(ana.token, second.id, 0, {
        exercise: 'bench',
        weightKg: 62.5,
        reps: 8,
      });
      const better = await putSet(ana.token, second.id, 1, {
        exercise: 'bench',
        weightKg: 65,
        reps: 5,
      });
      const sameReps = await putSet(ana.token, second.id, 2, { exercise: 'pullUps', reps: 10 });
      expect([tie.isPR, better.isPR, sameReps.isPR]).toEqual([false, true, false]);

      const { workout, newRecords, postId } = await finish(ana.token, second.id, {
        publish: false,
      });
      expect(workout.prCount).toBe(1);
      expect(postId).toBeNull();
      // 65 × 5 da 75,83 de 1RM: no supera los 80 de 60 × 10.
      expect(newRecords).toEqual([
        { exerciseId: ids.bench, type: 'max_weight', value: 65, previousValue: 62.5 },
      ]);

      const history = exerciseHistorySchema.parse(
        (await as(ana.token).get(`/exercises/${ids.bench}/history`).expect(200)).body,
      );
      expect(history).toEqual({
        exerciseId: ids.bench,
        lastPerformedAt: workout.startedAt,
        lastSets: [
          { weightKg: 62.5, reps: 8, durationSec: null },
          { weightKg: 65, reps: 5, durationSec: null },
        ],
        best: { maxWeightKg: 65, est1rmKg: 80, maxReps: null },
      });

      const records = myRecordsResponseSchema.parse(
        (await as(ana.token).get('/me/records').expect(200)).body,
      );
      expect(records.items.map((r) => [r.exerciseId, r.type, r.value])).toEqual([
        [ids.pullUps, 'max_reps', 10],
        [ids.bench, 'max_weight', 65],
        [ids.bench, 'est_1rm', 80],
      ]);
      expect(records.exercises.map((e) => e.id).sort()).toEqual([ids.bench, ids.pullUps].sort());
    });

    it('dos pedidos de terminar a la vez: uno gana y nada se duplica', async () => {
      const ana = await signUp('ana');
      const { id } = await startWorkout(ana.token);
      await putSet(ana.token, id, 0, { exercise: 'bench', weightKg: 60, reps: 10 });

      const responses = await Promise.all([
        as(ana.token).post(`/workouts/${id}/finish`),
        as(ana.token).post(`/workouts/${id}/finish`),
      ]);
      expect(responses.map((res) => res.status).sort()).toEqual([200, 409]);

      expect(await prisma.personalRecord.count({ where: { userId: ana.userId } })).toBe(2);
      expect(await prisma.post.count({ where: { authorId: ana.userId } })).toBe(1);
      const activity = await prisma.dailyActivity.findFirstOrThrow({
        where: { userId: ana.userId },
      });
      expect(activity.sessions).toBe(1);
    });

    it('no termina sin series marcadas ni acepta series en un entreno cerrado', async () => {
      const ana = await signUp('ana');
      const { id } = await startWorkout(ana.token);
      await putSet(ana.token, id, 0, { exercise: 'bench', weightKg: 60, reps: 10, done: false });

      const empty = await as(ana.token).post(`/workouts/${id}/finish`).expect(409);
      expect(errorCode(empty.body)).toBe('WORKOUT_EMPTY');

      await putSet(ana.token, id, 1, { exercise: 'bench', weightKg: 60, reps: 10 });
      const { workout } = await finish(ana.token, id);
      // Menos de 10 minutos: el día queda registrado pero no como entrenado.
      expect(workout.durationSec).toBeLessThan(600);
      const activity = await prisma.dailyActivity.findFirstOrThrow({
        where: { userId: ana.userId },
      });
      expect(activity.state).toBe('rest');

      const late = await as(ana.token)
        .put(`/workouts/${id}/sets/${randomUUID()}`, {
          exerciseId: ids.bench,
          order: 2,
          weightKg: 60,
          reps: 5,
        })
        .expect(409);
      expect(errorCode(late.body)).toBe('WORKOUT_NOT_ACTIVE');
    });
  });

  describe('ver y descartar', () => {
    it('el entreno en curso solo lo ve su dueño; el terminado, cualquiera', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const { id } = await startWorkout(ana.token);
      await putSet(ana.token, id, 0, { exercise: 'bench', weightKg: 60, reps: 10 });

      await as(beto.token).get(`/workouts/${id}`).expect(404);
      await as(beto.token)
        .put(`/workouts/${id}/sets/${randomUUID()}`, { exerciseId: ids.bench, order: 1 })
        .expect(404);
      await as(beto.token).post(`/workouts/${id}/finish`).expect(404);

      await finish(ana.token, id);
      const seen = await getWorkout(beto.token, id);
      expect(seen.sets).toHaveLength(1);
      expect(seen.exercises.map((e) => e.id)).toEqual([ids.bench]);
    });

    it('descarta el entreno en curso y deja empezar otro', async () => {
      const ana = await signUp('ana');
      const { id } = await startWorkout(ana.token);

      await as(ana.token).delete(`/workouts/${id}`).expect(204);
      await as(ana.token).delete(`/workouts/${id}`).expect(204);
      await as(ana.token).get('/workouts/active').expect(404);
      await as(ana.token).get(`/workouts/${id}`).expect(404);
      await startWorkout(ana.token);
    });

    it('lista los entrenos terminados de un usuario, del más nuevo al más viejo, por cursor', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const finished: string[] = [];
      for (let i = 0; i < 3; i++) {
        const { id } = await startWorkout(ana.token);
        await putSet(ana.token, id, 0, { exercise: 'pullUps', reps: 5 + i });
        await finish(ana.token, id, { publish: false });
        await moveStart(id, 60 * (3 - i));
        finished.push(id);
      }
      await startWorkout(ana.token); // en curso: no aparece

      const url = `/users/${ana.userId}/workouts`;
      const first = workoutListSchema.parse(
        (await as(beto.token).get(`${url}?limit=2`).expect(200)).body,
      );
      expect(first.items.map((w) => w.id)).toEqual([finished[2], finished[1]]);
      expect(first.nextCursor).not.toBeNull();

      const second = workoutListSchema.parse(
        (await as(beto.token).get(`${url}?limit=2&cursor=${first.nextCursor}`).expect(200)).body,
      );
      expect(second.items.map((w) => w.id)).toEqual([finished[0]]);
      expect(second.nextCursor).toBeNull();

      const badCursor = await as(beto.token).get(`${url}?cursor=nope`).expect(400);
      expect(errorCode(badCursor.body)).toBe('BAD_REQUEST');
      await as(beto.token).get(`/users/${randomUUID()}/workouts`).expect(404);
    });
  });

  describe('compartir', () => {
    it('trae el número de sesión, la racha de hoy y la publicación, solo para su dueño', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const share = async (id: string) =>
        workoutShareSchema.parse(
          (await as(ana.token).get(`/workouts/${id}/share`).expect(200)).body,
        );

      const discarded = await startWorkout(ana.token);
      await as(ana.token).delete(`/workouts/${discarded.id}`).expect(204);
      const first = await startWorkout(ana.token);
      await putSet(ana.token, first.id, 0, { exercise: 'bench', weightKg: 60, reps: 10 });
      await as(ana.token).get(`/workouts/${first.id}/share`).expect(404); // en curso
      await moveStart(first.id, 90);
      const { postId } = await finish(ana.token, first.id);
      const second = await startWorkout(ana.token);
      await putSet(ana.token, second.id, 0, { exercise: 'pullUps', reps: 8 });
      await moveStart(second.id, 30);
      await finish(ana.token, second.id, { publish: false });

      const shared = await share(first.id);
      expect(shared).toMatchObject({ number: 1, streakDays: 1, postId });
      expect(shared.workout).toEqual(await getWorkout(ana.token, first.id));
      // Los descartados no cuentan, y sin publicar no hay link.
      expect(await share(second.id)).toMatchObject({ number: 2, streakDays: 1, postId: null });

      await as(beto.token).get(`/workouts/${first.id}/share`).expect(404);
    });
  });

  describe('ejercicios', () => {
    it('busca sin importar acentos ni mayúsculas, y filtra', async () => {
      const ana = await signUp('ana');
      const search = async (query: Record<string, string>) =>
        exercisesResponseSchema
          .parse((await as(ana.token).get('/exercises').query(query).expect(200)).body)
          .items.map((e) => e.slug);

      expect(await search({ query: 'ELEVACION lateral (prueba)' })).toEqual([
        'prueba-elevacion-lateral',
      ]);
      expect(await search({ query: '(prueba)', muscleGroup: 'core' })).toEqual(['prueba-plancha']);
      expect(await search({ query: '(prueba)', poseSupported: 'true' })).toEqual([
        'prueba-dominadas',
      ]);

      await as(ana.token).get(`/exercises/${randomUUID()}/history`).expect(404);
      await as(ana.token).get('/exercises/no-es-un-id/history').expect(400);
    });

    it('sin entrenos previos, el historial viene vacío', async () => {
      const ana = await signUp('ana');
      const res = await as(ana.token).get(`/exercises/${ids.pullUps}/history`).expect(200);
      expect(exerciseHistorySchema.parse(res.body)).toEqual({
        exerciseId: ids.pullUps,
        lastPerformedAt: null,
        lastSets: [],
        best: { maxWeightKg: null, est1rmKg: null, maxReps: null },
      });
    });
  });
});
