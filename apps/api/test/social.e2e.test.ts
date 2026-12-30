import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  apiErrorSchema,
  authResponseSchema,
  commentListSchema,
  commentSchema,
  feedSchema,
  finishWorkoutResponseSchema,
  followResponseSchema,
  likeResponseSchema,
  postSchema,
  publishRoutineResponseSchema,
  routineSchema,
  userListSchema,
  userProfileSchema,
  workoutSchema,
  type Feed,
  type UserList,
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

type Session = { token: string; userId: string };

const exerciseData = {
  slug: 'prueba-social-press',
  name: 'Press (prueba social)',
  muscleGroup: 'chest',
  equipment: 'barbell',
  trackingType: 'weight_reps',
} as const;

describe('Social', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let exerciseId = '';
  let gymId = '';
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
    const exercise = await prisma.exercise.upsert({
      where: { slug: exerciseData.slug },
      create: exerciseData,
      update: exerciseData,
    });
    exerciseId = exercise.id;
  });

  beforeEach(async () => {
    testNumber += 1;
    ip = `10.17.${testNumber}.1`;
    // Vaciar User en cascada también vacía Gym, por su creador.
    await truncate();
    const gym = await prisma.gym.create({
      data: {
        name: 'Iron Club Núñez',
        address: 'Cabildo 1',
        city: 'Buenos Aires',
        country: 'Argentina',
        lat: -34.5,
        lng: -58.4,
      },
    });
    gymId = gym.id;
  });

  afterAll(async () => {
    await truncate();
    await prisma.gym.deleteMany({ where: { id: gymId } });
    await prisma.exercise.delete({ where: { id: exerciseId } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  function as({ token }: Session) {
    const auth = (req: request.Test) =>
      req.set('Authorization', `Bearer ${token}`).set('X-Forwarded-For', ip);
    return {
      get: (url: string) => auth(http().get(url)),
      post: (url: string, body: object = {}) => auth(http().post(url)).send(body),
      put: (url: string, body: object) => auth(http().put(url)).send(body),
      delete: (url: string) => auth(http().delete(url)),
    };
  }

  async function signUp(username: string, displayName = username): Promise<Session> {
    const res = await http()
      .post('/auth/register')
      .set('X-Forwarded-For', ip)
      .send({
        email: `${username}@example.com`,
        password: 'una-clave-segura',
        username,
        displayName,
      })
      .expect(201);
    const { user, tokens } = authResponseSchema.parse(res.body);
    return { token: tokens.accessToken, userId: user.id };
  }

  const errorCode = (body: unknown) => apiErrorSchema.parse(body).error.code;

  const follow = async (who: Session, whom: Session) =>
    followResponseSchema.parse(
      (await as(who).post(`/users/${whom.userId}/follow`).expect(200)).body,
    );

  const users = async (who: Session, url: string): Promise<UserList> =>
    userListSchema.parse((await as(who).get(url).expect(200)).body);

  const feed = async (who: Session, query = ''): Promise<Feed> =>
    feedSchema.parse((await as(who).get(`/feed${query}`).expect(200)).body);

  async function addPost(author: Session, text: string, createdAt?: Date): Promise<string> {
    const post = await prisma.post.create({
      data: { authorId: author.userId, type: 'routine', text, ...(createdAt ? { createdAt } : {}) },
    });
    return post.id;
  }

  /** Recorre todas las páginas y devuelve los ids en orden. */
  async function walk(
    page: (query: string) => Promise<{ items: { id: string }[]; nextCursor: string | null }>,
  ): Promise<string[]> {
    const ids: string[] = [];
    let cursor: string | null = null;
    for (let i = 0; i < 10; i += 1) {
      const result = await page(`limit=2${cursor ? `&cursor=${cursor}` : ''}`);
      ids.push(...result.items.map((item) => item.id));
      cursor = result.nextCursor;
      if (!cursor) return ids;
    }
    throw new Error('La paginación no termina.');
  }

  describe('seguir', () => {
    it('es idempotente y actualiza los contadores del perfil', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const both = await Promise.all([follow(ana, beto), follow(ana, beto)]);
      expect(both).toEqual([
        { isFollowing: true, followersCount: 1 },
        { isFollowing: true, followersCount: 1 },
      ]);

      const profile = userProfileSchema.parse(
        (await as(ana).get(`/users/${beto.userId}`).expect(200)).body,
      );
      expect(profile).toMatchObject({
        username: 'beto',
        followersCount: 1,
        followingCount: 0,
        workoutsCount: 0,
        isFollowing: true,
        gym: null,
      });
      const mine = userProfileSchema.parse(
        (await as(ana).get(`/users/${ana.userId}`).expect(200)).body,
      );
      expect(mine).toMatchObject({ followingCount: 1, isFollowing: false });

      for (let i = 0; i < 2; i += 1) {
        const res = await as(ana).delete(`/users/${beto.userId}/follow`).expect(200);
        expect(res.body).toEqual({ isFollowing: false, followersCount: 0 });
      }
    });

    it('rechaza seguirse a uno mismo, a alguien que no existe y sin sesión', async () => {
      const ana = await signUp('ana');
      const self = await as(ana).post(`/users/${ana.userId}/follow`).expect(409);
      expect(errorCode(self.body)).toBe('CANNOT_FOLLOW_SELF');
      await as(ana).post(`/users/${randomUUID()}/follow`).expect(404);
      await as(ana).get(`/users/${randomUUID()}`).expect(404);
      await http().get('/feed').set('X-Forwarded-For', ip).expect(401);
    });

    it('lista seguidores y seguidos paginados, con si los sigo yo', async () => {
      const ana = await signUp('ana');
      const others = [];
      for (const name of ['beto', 'caro', 'dani']) others.push(await signUp(name));
      for (const other of others) await follow(other, ana);
      await follow(ana, others[1]!);
      // Misma fecha para todos: el cursor tiene que desempatar por id.
      await prisma.follow.updateMany({ data: { createdAt: new Date('2026-12-01T10:00:00Z') } });

      const ids = await walk((query) => users(ana, `/users/${ana.userId}/followers?${query}`));
      expect([...ids].sort()).toEqual(others.map((other) => other.userId).sort());

      const followers = await users(ana, `/users/${ana.userId}/followers`);
      expect(
        followers.items.filter((user) => user.isFollowing).map((user) => user.username),
      ).toEqual(['caro']);
      const following = await users(others[0]!, `/users/${ana.userId}/following`);
      expect(following.items).toMatchObject([{ username: 'caro', isFollowing: false }]);
    });
  });

  describe('buscar', () => {
    it('encuentra por usuario, nombre o gym, sin acentos y con el usuario primero', async () => {
      const ana = await signUp('ana');
      const nunez = await signUp('nunez', 'Beto');
      const nunezFit = await signUp('nunez_fit', 'Caro');
      const byName = await signUp('dani', 'Daniela Núñez');
      const byGym = await signUp('eze', 'Ezequiel');
      await prisma.user.update({ where: { id: byGym.userId }, data: { gymId } });
      await follow(ana, byGym);

      const expected = [nunez, nunezFit, byName, byGym].map((user) => user.userId);
      const all = await users(ana, `/users/search?q=${encodeURIComponent('@NÚÑEZ')}`);
      expect(all.items.map((user) => user.id)).toEqual(expected);
      expect(all.items[3]).toMatchObject({ gymName: 'Iron Club Núñez', isFollowing: true });
      expect(await walk((query) => users(ana, `/users/search?q=nunez&${query}`))).toEqual(expected);
    });

    it('no me incluye y trata % y _ como texto', async () => {
      const ana = await signUp('ana');
      await signUp('beto');
      const search = async (q: string) =>
        (await users(ana, `/users/search?q=${encodeURIComponent(q)}`)).items;
      expect(await search('ana')).toEqual([]);
      expect(await search('%')).toEqual([]);
      expect(await search('_')).toEqual([]);
      expect(await search('@')).toEqual([]);
      await as(ana).get('/users/search').expect(400);
      await as(ana).get('/users/search?q=beto&cursor=roto').expect(400);
    });
  });

  describe('sugerencias', () => {
    const suggested = async (who: Session) =>
      userListSchema.parse((await as(who).get('/users/suggestions').expect(200)).body).items;

    it('trae gente de mi gym que no sigo, primero quien entrenó hace menos', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const caro = await signUp('caro');
      const dani = await signUp('dani');
      const eze = await signUp('eze');
      await signUp('flor');
      const members = [ana, beto, caro, dani, eze].map((user) => user.userId);
      await prisma.user.updateMany({ where: { id: { in: members } }, data: { gymId } });
      const workout = (who: Session, day: number, status: 'finished' | 'discarded') =>
        prisma.workoutSession.create({
          data: {
            userId: who.userId,
            title: 'Push',
            status,
            startedAt: new Date(Date.UTC(2026, 11, day)),
          },
        });
      await workout(caro, 1, 'finished');
      await workout(dani, 3, 'finished');
      // Un entreno descartado no cuenta.
      await workout(beto, 5, 'discarded');

      const names = async () => (await suggested(ana)).map((user) => user.username);
      // Sin mí, y sin Flor, que no es del gym.
      expect(await names()).toEqual(['dani', 'caro', 'beto', 'eze']);
      expect((await suggested(ana))[0]).toMatchObject({
        gymName: 'Iron Club Núñez',
        isFollowing: false,
      });

      await follow(ana, dani);
      expect(await names()).toEqual(['caro', 'beto', 'eze']);
      // Que me sigan no me saca a nadie de la lista.
      await follow(caro, ana);
      expect(await names()).toEqual(['caro', 'beto', 'eze']);
    });

    it('viene vacía si no tengo gym y pide sesión', async () => {
      const ana = await signUp('ana');
      await signUp('beto');
      expect(await suggested(ana)).toEqual([]);
      await http().get('/users/suggestions').set('X-Forwarded-For', ip).expect(401);
    });
  });

  describe('feed', () => {
    it('muestra el entreno con sus récords y la rutina publicada de quien sigo', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const started = await as(beto).post('/workouts', { title: 'Push', gymId }).expect(201);
      const workout = workoutSchema.parse(started.body);
      await as(beto)
        .put(`/workouts/${workout.id}/sets/${randomUUID()}`, {
          exerciseId,
          order: 0,
          weightKg: 100,
          reps: 3,
          completedAt: new Date().toISOString(),
        })
        .expect(200);
      // La mejor es la más pesada, no la última.
      await as(beto)
        .put(`/workouts/${workout.id}/sets/${randomUUID()}`, {
          exerciseId,
          order: 1,
          weightKg: 60,
          reps: 5,
          completedAt: new Date().toISOString(),
        })
        .expect(200);
      const finished = finishWorkoutResponseSchema.parse(
        (await as(beto).post(`/workouts/${workout.id}/finish`, { text: 'Pesado' }).expect(200))
          .body,
      );
      const routine = routineSchema.parse(
        (
          await as(beto)
            .post('/routines', {
              title: 'Mi push',
              items: [{ exerciseId, targetSets: 3, targetReps: 8 }],
            })
            .expect(201)
        ).body,
      );
      const published = publishRoutineResponseSchema.parse(
        (await as(beto).post(`/routines/${routine.id}/publish`).expect(200)).body,
      );

      expect((await feed(ana)).items).toEqual([]);
      await follow(ana, beto);
      const { items } = await feed(ana);
      expect(items.map((post) => post.id)).toEqual([published.postId, finished.postId]);
      expect(items[0]).toMatchObject({
        type: 'routine',
        workout: null,
        routine: { routineId: routine.id, title: 'Mi push', exercisesCount: 1, copiesCount: 0 },
      });
      expect(items[1]).toMatchObject({
        type: 'workout',
        text: 'Pesado',
        author: { username: 'beto' },
        likedByMe: false,
        routine: null,
        workout: {
          workoutId: workout.id,
          title: 'Push',
          volumeKg: 600,
          prCount: 1,
          gymName: 'Iron Club Núñez',
        },
      });
      expect(items[1]!.workout!.exercises).toEqual([
        expect.objectContaining({
          name: exerciseData.name,
          sets: 2,
          weightKg: 100,
          reps: 3,
          durationSec: null,
        }),
      ]);
      expect(items[1]!.workout!.highlights).toHaveLength(2);
      expect(items[1]!.workout!.highlights).toContainEqual({
        exerciseName: exerciseData.name,
        type: 'max_weight',
        value: 100,
      });
    });

    it('en "Tu gym" ves a quien entrena donde tú, sin seguirlo y sin sus fotos sueltas', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const caro = await signUp('caro');
      const inGym = async (...people: Session[]) =>
        prisma.user.updateMany({
          where: { id: { in: people.map(({ userId }) => userId) } },
          data: { gymId },
        });
      const posted = await addPost(beto, 'del gym');
      await addPost(caro, 'de otro gym');
      await prisma.post.create({
        data: { authorId: beto.userId, type: 'photo', imageUrl: 'https://fotos.test/1.jpg' },
      });
      const ids = async () => (await feed(ana, '?scope=gym')).items.map(({ id }) => id);

      await inGym(beto);
      expect(await ids()).toEqual([]);
      await inGym(ana);
      await addPost(ana, 'la mía');
      expect(await ids()).toEqual([posted]);
      await as(ana).get('/feed?scope=todos').expect(400);
    });

    it('muestra el resultado de un duelo con los dos competidores', async () => {
      const ana = await signUp('ana', 'Ana Paz');
      const beto = await signUp('beto', 'Beto Ruiz');
      const attempt = ({ userId }: Session, reps: number) => ({
        userId,
        exerciseId,
        reps,
        durationSec: 60,
        formScore: 90,
        repTimestamps: [],
        angleSummary: {},
        avgConfidence: 0.9,
        device: 'prueba',
        appVersion: '0.0.0',
      });
      const addDuel = async (winnerId: string | null, reps: [number, number]) => {
        const duel = await prisma.duel.create({
          data: {
            challengerId: beto.userId,
            opponentId: ana.userId,
            exerciseId,
            status: 'completed',
            expiresAt: new Date(),
            winnerId,
            attempts: { create: [attempt(ana, reps[1]), attempt(beto, reps[0])] },
          },
        });
        await prisma.post.create({
          data: { authorId: beto.userId, type: 'duel', duelId: duel.id },
        });
      };
      await addDuel(null, [30, 30]);
      await addDuel(beto.userId, [42, 37]);

      const [won, tied] = (await feed(beto)).items;
      expect(won).toMatchObject({
        type: 'duel',
        workout: null,
        duel: {
          exerciseName: exerciseData.name,
          challenger: { username: 'beto', displayName: 'Beto Ruiz' },
          opponent: { username: 'ana', displayName: 'Ana Paz' },
          challengerReps: 42,
          opponentReps: 37,
          winner: { username: 'beto' },
        },
      });
      expect(tied!.duel).toMatchObject({ winner: null, challengerReps: 30, opponentReps: 30 });
    });

    it('trae propios y de seguidos en orden, y pagina sin duplicados ni huecos', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const stranger = await signUp('caro');
      await follow(ana, beto);
      const at = (minute: number) => new Date(Date.UTC(2026, 11, 1, 10, minute));
      const oldest = await addPost(ana, '1', at(1));
      const tied = [
        await addPost(beto, '2', at(2)),
        await addPost(ana, '2', at(2)),
        await addPost(beto, '2', at(2)),
      ];
      const newest = await addPost(beto, '3', at(3));
      await addPost(stranger, 'no', at(4));

      const expected = [newest, ...tied.sort().reverse(), oldest];
      expect(await walk((query) => feed(ana, `?${query}`))).toEqual(expected);

      // Un post nuevo entre dos páginas no repite ninguno.
      const first = await feed(ana, '?limit=2');
      await addPost(beto, 'recién');
      const second = await feed(ana, `?limit=3&cursor=${first.nextCursor}`);
      expect([...first.items, ...second.items].map((post) => post.id)).toEqual(expected);
      await as(ana).get('/feed?cursor=roto').expect(400);
    });
  });

  describe('likes', () => {
    it('son idempotentes y el contador queda exacto con pedidos a la vez', async () => {
      const ana = await signUp('ana');
      const fans = [];
      for (const name of ['beto', 'caro', 'dani']) fans.push(await signUp(name));
      const postId = await addPost(ana, 'hola');
      const url = `/posts/${postId}/like`;
      const likes = () => prisma.like.count({ where: { postId } });
      const count = async () =>
        (await prisma.post.findUniqueOrThrow({ where: { id: postId } })).likesCount;

      // Cada uno toca tres veces a la vez.
      await Promise.all(fans.flatMap((fan) => [1, 2, 3].map(() => as(fan).post(url).expect(200))));
      expect([await likes(), await count()]).toEqual([3, 3]);

      // Unos sacan el like mientras otro lo repite.
      await Promise.all([
        as(fans[0]!).delete(url).expect(200),
        as(fans[0]!).delete(url).expect(200),
        as(fans[1]!).delete(url).expect(200),
        as(fans[2]!).post(url).expect(200),
      ]);
      expect([await likes(), await count()]).toEqual([1, 1]);

      const last = likeResponseSchema.parse((await as(fans[2]!).post(url).expect(200)).body);
      expect(last).toEqual({ liked: true, likesCount: 1 });
      const seen = postSchema.parse((await as(fans[2]!).get(`/posts/${postId}`).expect(200)).body);
      expect(seen).toMatchObject({ likedByMe: true, likesCount: 1 });
      const other = await as(ana).get(`/posts/${postId}`).expect(200);
      expect(postSchema.parse(other.body).likedByMe).toBe(false);
      await as(ana).post(`/posts/${randomUUID()}/like`).expect(404);
    });
  });

  describe('comentarios', () => {
    it('se leen en orden, paginados, y el contador queda exacto', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const postId = await addPost(ana, 'hola');
      const url = `/posts/${postId}/comments`;
      await Promise.all(
        ['a', 'b', 'c', 'd', 'e'].map((text) => as(beto).post(url, { text }).expect(201)),
      );
      const post = await prisma.post.findUniqueOrThrow({ where: { id: postId } });
      expect(post.commentsCount).toBe(5);

      const rows = await prisma.comment.findMany({
        where: { postId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
      const ids = await walk(async (query) =>
        commentListSchema.parse((await as(ana).get(`${url}?${query}`).expect(200)).body),
      );
      expect(ids).toEqual(rows.map((row) => row.id));

      await as(beto).post(url, { text: '   ' }).expect(400);
      await as(beto).get(`/posts/${randomUUID()}/comments`).expect(404);
      await as(beto).post(`/posts/${randomUUID()}/comments`, { text: 'x' }).expect(404);
    });

    it('los borra su autor o el dueño del post, y nadie más', async () => {
      const ana = await signUp('ana');
      const beto = await signUp('beto');
      const caro = await signUp('caro');
      const postId = await addPost(ana, 'hola');
      const comment = async () =>
        commentSchema.parse(
          (await as(beto).post(`/posts/${postId}/comments`, { text: 'Crack' }).expect(201)).body,
        );
      const first = await comment();
      const second = await comment();
      expect(first).toMatchObject({ postId, text: 'Crack', author: { username: 'beto' } });

      const denied = await as(caro).delete(`/comments/${first.id}`).expect(403);
      expect(errorCode(denied.body)).toBe('FORBIDDEN');
      await as(beto).delete(`/comments/${first.id}`).expect(204);
      await as(ana).delete(`/comments/${second.id}`).expect(204);
      await as(ana).delete(`/comments/${second.id}`).expect(404);
      const post = await prisma.post.findUniqueOrThrow({ where: { id: postId } });
      expect(post.commentsCount).toBe(0);
    });
  });
});
