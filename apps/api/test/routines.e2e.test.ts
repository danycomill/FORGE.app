import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  apiErrorSchema,
  authResponseSchema,
  publishRoutineResponseSchema,
  routineListSchema,
  routineSchema,
  workoutSchema,
  type Routine,
  type RoutineList,
} from '@forge/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';

// Usan el Postgres real con las migraciones aplicadas, igual que workouts.e2e.test.ts.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL ??= 'postgresql://forge:forge@localhost:5432/forge';
process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-'.padEnd(40, 'x');

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

/** Ejercicios propios del test: la base de CI no tiene el seed. Se borran al final. */
const testExercises = [
  {
    slug: 'prueba-rutina-sentadilla',
    name: 'Sentadilla (prueba)',
    muscleGroup: 'quads',
    equipment: 'barbell',
    trackingType: 'weight_reps',
  },
  {
    slug: 'prueba-rutina-fondos',
    name: 'Fondos (prueba)',
    muscleGroup: 'triceps',
    equipment: 'bodyweight',
    trackingType: 'reps',
  },
] as const;

describe('Rutinas', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let squat = '';
  let dips = '';
  // Cada test sale de una IP distinta: así no comparten el rate limit.
  let ip = '';
  let testNumber = 0;

  const truncate = () =>
    prisma.$executeRawUnsafe(
      'TRUNCATE "AuthAttempt", "RefreshToken", "User" RESTART IDENTITY CASCADE',
    );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const rows = [];
    for (const data of testExercises) {
      rows.push(
        await prisma.exercise.upsert({ where: { slug: data.slug }, create: data, update: data }),
      );
    }
    squat = rows[0]!.id;
    dips = rows[1]!.id;
  });

  beforeEach(async () => {
    testNumber += 1;
    ip = `10.12.${testNumber}.1`;
    await truncate();
  });

  afterAll(async () => {
    await truncate();
    await prisma.exercise.deleteMany({ where: { slug: { in: testExercises.map((e) => e.slug) } } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());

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

  const errorCode = (body: unknown) => apiErrorSchema.parse(body).error.code;

  const legDay = () => ({
    title: 'Día de pierna',
    description: 'Pesado',
    items: [
      { exerciseId: squat, targetSets: 5, targetReps: 5, notes: 'Profundas' },
      { exerciseId: dips, targetSets: 3, targetReps: 12 },
    ],
  });

  async function create(token: string, body: object = legDay()): Promise<Routine> {
    const res = await as(token).post('/routines', body).expect(201);
    return routineSchema.parse(res.body);
  }

  async function publish(token: string, id: string, body: object = {}) {
    const res = await as(token).post(`/routines/${id}/publish`, body).expect(200);
    return publishRoutineResponseSchema.parse(res.body);
  }

  async function copy(token: string, id: string): Promise<Routine> {
    const res = await as(token).post(`/routines/${id}/copy`).expect(200);
    return routineSchema.parse(res.body);
  }

  async function list(token: string, url: string): Promise<RoutineList> {
    return routineListSchema.parse((await as(token).get(url).expect(200)).body);
  }

  describe('crear y leer', () => {
    it('nace privada, con los ejercicios en el orden enviado', async () => {
      const ana = await signUp('ana');
      const routine = await create(ana.token);

      expect(routine).toMatchObject({
        title: 'Día de pierna',
        description: 'Pesado',
        isPublic: false,
        copiedFromId: null,
        copiesCount: 0,
        author: { id: ana.userId, username: 'ana' },
        items: [
          { exerciseId: squat, order: 0, targetSets: 5, targetReps: 5, notes: 'Profundas' },
          { exerciseId: dips, order: 1, targetSets: 3, targetReps: 12, notes: null },
        ],
      });
      const res = await as(ana.token).get(`/routines/${routine.id}`).expect(200);
      expect(res.body).toEqual(routine);
    });

    it('acepta un ejercicio repetido y lo detalla una sola vez', async () => {
      const ana = await signUp('ana');
      const item = { exerciseId: squat, targetSets: 1, targetReps: 5 };
      const routine = await create(ana.token, { title: 'Doble', items: [item, item] });
      expect(routine.items).toHaveLength(2);
      expect(routine.exercises).toHaveLength(1);
    });

    it('rechaza una rutina vacía, un ejercicio inexistente y un pedido sin sesión', async () => {
      const ana = await signUp('ana');
      const empty = await as(ana.token).post('/routines', { title: 'X', items: [] }).expect(400);
      expect(errorCode(empty.body)).toBe('VALIDATION_ERROR');

      const items = [{ exerciseId: randomUUID(), targetSets: 1, targetReps: 1 }];
      await as(ana.token).post('/routines', { title: 'X', items }).expect(404);
      await http().get('/routines').set('X-Forwarded-For', ip).expect(401);
    });
  });

  describe('editar y borrar', () => {
    it('el autor reemplaza la rutina entera', async () => {
      const ana = await signUp('ana');
      const { id } = await create(ana.token);
      const res = await as(ana.token)
        .put(`/routines/${id}`, {
          title: 'Solo fondos',
          items: [{ exerciseId: dips, targetSets: 4, targetReps: 8 }],
        })
        .expect(200);
      const updated = routineSchema.parse(res.body);
      expect(updated).toMatchObject({ id, title: 'Solo fondos', description: null });
      expect(updated.items).toEqual([
        { exerciseId: dips, order: 0, targetSets: 4, targetReps: 8, notes: null },
      ]);
    });

    it('si la edición falla, la rutina queda como estaba', async () => {
      const ana = await signUp('ana');
      const routine = await create(ana.token);
      const items = [{ exerciseId: randomUUID(), targetSets: 1, targetReps: 1 }];
      await as(ana.token).put(`/routines/${routine.id}`, { title: 'X', items }).expect(404);
      const res = await as(ana.token).get(`/routines/${routine.id}`).expect(200);
      expect(res.body).toEqual(routine);
    });

    it('otro usuario no puede editar, borrar ni publicar una rutina pública', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const { id } = await create(ana.token);
      await publish(ana.token, id);

      const put = await as(beto.token).put(`/routines/${id}`, legDay()).expect(403);
      expect(errorCode(put.body)).toBe('FORBIDDEN');
      await as(beto.token).delete(`/routines/${id}`).expect(403);
      await as(beto.token).post(`/routines/${id}/publish`).expect(403);
      await as(ana.token).get(`/routines/${id}`).expect(200);
    });

    it('una rutina privada ajena responde 404 en todo', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const { id } = await create(ana.token);
      await as(beto.token).get(`/routines/${id}`).expect(404);
      await as(beto.token).put(`/routines/${id}`, legDay()).expect(404);
      await as(beto.token).delete(`/routines/${id}`).expect(404);
      await as(beto.token).post(`/routines/${id}/copy`).expect(404);
    });

    it('borrarla borra su post, pero no las copias ni los entrenos', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const { id } = await create(ana.token);
      const { postId } = await publish(ana.token, id);
      const copied = await copy(beto.token, id);
      const started = await as(beto.token).post('/workouts', { routineId: id }).expect(201);
      const workout = workoutSchema.parse(started.body);
      expect(workout.title).toBe('Día de pierna');

      await as(ana.token).delete(`/routines/${id}`).expect(204);
      await as(ana.token).get(`/routines/${id}`).expect(404);
      expect(await prisma.post.findUnique({ where: { id: postId } })).toBeNull();

      const left = await as(beto.token).get(`/routines/${copied.id}`).expect(200);
      expect(routineSchema.parse(left.body)).toMatchObject({ copiedFromId: null });
      const active = await as(beto.token).get('/workouts/active').expect(200);
      expect(workoutSchema.parse(active.body)).toMatchObject({ id: workout.id, routineId: null });
    });
  });

  describe('publicar', () => {
    it('la hace pública y crea un solo post aunque se repita el pedido', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const { id } = await create(ana.token);

      const results = await Promise.all([
        publish(ana.token, id, { text: 'Mi rutina' }),
        publish(ana.token, id, { text: 'Mi rutina' }),
      ]);
      expect(results[0].postId).toBe(results[1].postId);
      expect(results[0].routine.isPublic).toBe(true);
      expect(await prisma.post.findMany({ where: { routineId: id } })).toMatchObject([
        { authorId: ana.userId, type: 'routine', text: 'Mi rutina' },
      ]);
      await as(beto.token).get(`/routines/${id}`).expect(200);
    });
  });

  describe('copiar', () => {
    it('queda en mis rutinas, privada, y suma 1 al original sin cambiar su edición', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const { id } = await create(ana.token);
      const { routine: original } = await publish(ana.token, id);

      const copied = await copy(beto.token, id);
      expect(copied).toMatchObject({
        copiedFromId: id,
        isPublic: false,
        copiesCount: 0,
        author: { id: beto.userId },
        items: original.items,
      });
      expect((await list(beto.token, '/routines')).items.map((r) => r.id)).toEqual([copied.id]);

      const after = await as(ana.token).get(`/routines/${id}`).expect(200);
      expect(after.body).toEqual({ ...original, copiesCount: 1 });
    });

    it('copiarla dos veces a la vez da una sola copia y cuenta una vez', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const { id } = await create(ana.token);
      await publish(ana.token, id);

      const [first, second] = await Promise.all([copy(beto.token, id), copy(beto.token, id)]);
      expect(first.id).toBe(second.id);
      const after = await as(ana.token).get(`/routines/${id}`).expect(200);
      expect(routineSchema.parse(after.body).copiesCount).toBe(1);
    });

    it('editar el original no cambia la copia, y la propia no se copia', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const { id } = await create(ana.token);
      await publish(ana.token, id);
      const copied = await copy(beto.token, id);
      await as(ana.token)
        .put(`/routines/${id}`, { ...legDay(), title: 'Otra' })
        .expect(200);
      const res = await as(beto.token).get(`/routines/${copied.id}`).expect(200);
      expect(res.body).toEqual(copied);

      const own = await as(ana.token).post(`/routines/${id}/copy`).expect(409);
      expect(errorCode(own.body)).toBe('ROUTINE_IS_YOURS');
    });
  });

  describe('listas', () => {
    it('las mías traen todo; las de un perfil, solo las públicas, también para el dueño', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const hidden = await create(ana.token);
      const visible = await create(ana.token);
      await publish(ana.token, visible.id);

      const ids = async (token: string, url: string) =>
        (await list(token, url)).items.map((r) => r.id);
      const all = [visible.id, hidden.id].sort();
      expect((await ids(ana.token, '/routines')).sort()).toEqual(all);
      expect(await ids(ana.token, `/users/${ana.userId}/routines`)).toEqual([visible.id]);
      const seen = await list(beto.token, `/users/${ana.userId}/routines`);
      expect(seen.items).toMatchObject([{ id: visible.id, exercisesCount: 2 }]);
      await as(beto.token).get(`/users/${randomUUID()}/routines`).expect(404);
    });

    it('pagina por cursor sin repetir ni saltear, aun con la misma fecha', async () => {
      const ana = await signUp('ana');
      const created = [];
      for (let i = 0; i < 5; i += 1) created.push((await create(ana.token)).id);
      await prisma.routine.updateMany({ data: { createdAt: new Date('2026-12-01T10:00:00Z') } });

      const seen: string[] = [];
      let cursor: string | null = null;
      let pages = 0;
      do {
        const page: RoutineList = await list(
          ana.token,
          `/routines?limit=2${cursor ? `&cursor=${cursor}` : ''}`,
        );
        seen.push(...page.items.map((r) => r.id));
        cursor = page.nextCursor;
        pages += 1;
      } while (cursor && pages < 10);
      expect(pages).toBe(3);
      expect(seen).toHaveLength(5);
      expect([...seen].sort()).toEqual([...created].sort());
    });
  });
});
