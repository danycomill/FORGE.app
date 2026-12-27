import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  leaderboardMetricPeriods,
  leaderboardMetrics,
  leaderboardSchema,
  leaderboardScopes,
  type AuthResponse,
  type Leaderboard,
  type LeaderboardQuery,
} from '@forge/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';

// Usan el Postgres real con las migraciones aplicadas, igual que workouts.e2e.test.ts.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL ??= 'postgresql://forge:forge@localhost:5432/forge';
process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-'.padEnd(40, 'x');
const cronSecret = 'cron-de-prueba-'.padEnd(40, 'x');
process.env.CRON_SECRET = cronSecret;

import { AppModule } from '../src/app.module';
import { toDbDate } from '../src/common/db-date';
import {
  LeaderboardJobService,
  lastClosedWeek,
} from '../src/modules/leaderboards/leaderboard-job.service';
import { LeaderboardsService } from '../src/modules/leaderboards/leaderboards.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

const catalog = [
  { slug: 'press-banca', muscleGroup: 'chest', trackingType: 'weight_reps' },
  { slug: 'sentadilla', muscleGroup: 'quads', trackingType: 'weight_reps' },
  { slug: 'peso-muerto', muscleGroup: 'back', trackingType: 'weight_reps' },
  { slug: 'flexiones', muscleGroup: 'chest', trackingType: 'reps' },
  { slug: 'sentadillas', muscleGroup: 'quads', trackingType: 'reps' },
] as const;
type Slug = (typeof catalog)[number]['slug'];

/** Miércoles 16/12/2026: la semana va del lunes 14 al domingo 20. */
const now = new Date('2026-12-16T18:00:00.000Z');
const thisWeek = '2026-12-15T12:00:00.000Z';
const lastWeek = '2026-12-09T12:00:00.000Z';

describe('Rankings (Ligas)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let service: LeaderboardsService;
  let job: LeaderboardJobService;
  const exercises = new Map<Slug, string>();
  const createdSlugs: string[] = [];

  const truncate = () =>
    prisma.$executeRawUnsafe(
      'TRUNCATE "AuthAttempt", "RefreshToken", "User", "Gym" RESTART IDENTITY CASCADE',
    );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    service = app.get(LeaderboardsService);
    job = app.get(LeaderboardJobService);
    for (const data of catalog) {
      let row = await prisma.exercise.findUnique({ where: { slug: data.slug } });
      if (!row) {
        row = await prisma.exercise.create({
          data: { ...data, name: `${data.slug} (prueba)`, equipment: 'other' },
        });
        createdSlugs.push(data.slug);
      }
      exercises.set(data.slug, row.id);
    }
  });

  beforeEach(truncate);

  afterAll(async () => {
    await truncate();
    await prisma.exercise.deleteMany({ where: { slug: { in: createdSlugs } } });
    await app.close();
  });

  const exerciseId = (slug: Slug) => exercises.get(slug) ?? '';

  async function user(username: string, data: object = {}): Promise<string> {
    const row = await prisma.user.create({
      data: {
        username,
        displayName: username,
        email: `${username}@example.com`,
        passwordHash: 'x',
        ...data,
      },
    });
    return row.id;
  }

  async function workout(
    userId: string,
    {
      at = thisWeek,
      lifts = {},
      ...data
    }: {
      at?: string;
      lifts?: Partial<Record<Slug, number>>;
      volumeKg?: number;
      verified?: boolean;
      durationSec?: number;
      status?: 'active' | 'finished' | 'discarded';
    } = {},
  ): Promise<void> {
    const startedAt = new Date(at);
    await prisma.workoutSession.create({
      data: {
        userId,
        title: 'Prueba',
        status: 'finished',
        startedAt,
        durationSec: 3600,
        verified: true,
        ...data,
        sets: {
          create: Object.entries(lifts).map(([slug, weightKg], order) => ({
            id: randomUUID(),
            exerciseId: exerciseId(slug as Slug),
            order,
            weightKg,
            reps: 1,
            completedAt: startedAt,
          })),
        },
      },
    });
  }

  const board = (
    viewer: string,
    query: Pick<LeaderboardQuery, 'metric'> & Partial<LeaderboardQuery>,
    at = now,
  ): Promise<Leaderboard> =>
    service.leaderboard(viewer, { scope: 'world', limit: 20, ...query }, at);

  /** `usuario:puesto:valor` de todo lo que se ve. */
  const summary = ({ podium, rows }: Leaderboard) =>
    [...podium, ...rows].map(
      ({ user: { username }, rank, value }) => `${username}:${rank}:${value}`,
    );

  it('banca: cuenta lo levantado con check-in, aunque el récord haya sido sin check-in', async () => {
    const ana = await user('ana');
    const beto = await user('beto');
    const caro = await user('caro');
    await workout(ana, { lifts: { 'press-banca': 80 }, at: lastWeek });
    await workout(ana, { lifts: { 'press-banca': 70 } });
    await workout(beto, { lifts: { 'press-banca': 200 }, verified: false });
    await workout(beto, { lifts: { 'press-banca': 100 } });
    await workout(caro, { lifts: { 'press-banca': 300 }, status: 'active' });
    await workout(caro, { lifts: { 'press-banca': 300 }, status: 'discarded' });

    const allTime = await board(ana, { metric: 'bench' });
    expect(allTime.period).toBe('all_time');
    expect(allTime.athletes).toBe(2);
    expect(summary(allTime)).toEqual(['beto:1:100', 'ana:2:80']);
    expect(summary(await board(ana, { metric: 'bench', period: 'week' }))).toEqual([
      'beto:1:100',
      'ana:2:70',
    ]);
    expect((await board(caro, { metric: 'bench' })).me).toBeNull();
  });

  it('total: pide los tres básicos', async () => {
    const ana = await user('ana');
    const beto = await user('beto');
    await workout(ana, { lifts: { 'press-banca': 60, sentadilla: 100 }, at: lastWeek });
    await workout(ana, { lifts: { 'peso-muerto': 120.5 } });
    await workout(beto, { lifts: { 'press-banca': 150, sentadilla: 200 } });
    expect(summary(await board(ana, { metric: 'total' }))).toEqual(['ana:1:280.5']);
    expect(summary(await board(ana, { metric: 'total', period: 'week' }))).toEqual([]);
  });

  it('volumen y asistencia: solo la semana de cada uno, en su zona horaria', async () => {
    const ana = await user('ana', { timezone: 'America/Argentina/Buenos_Aires' });
    const beto = await user('beto', { timezone: 'Europe/Madrid' });
    // Lunes 14 a las 01:00 UTC: para Ana todavía es domingo 13; en Madrid ya es lunes.
    for (const id of [ana, beto]) {
      await workout(id, { at: '2026-12-14T01:00:00.000Z', volumeKg: 5000 });
      await workout(id, { at: '2026-12-15T12:00:00.000Z', volumeKg: 1000 });
      await workout(id, { at: '2026-12-15T15:00:00.000Z', volumeKg: 500 });
      await workout(id, { at: '2026-12-16T12:00:00.000Z', volumeKg: 100, durationSec: 300 });
      await workout(id, { at: '2026-12-16T13:00:00.000Z', volumeKg: 9000, verified: false });
    }
    const volume = await board(ana, { metric: 'weekly_volume', period: 'all_time' });
    expect(volume.period).toBe('week');
    expect(summary(volume)).toEqual(['beto:1:6600', 'ana:2:1600']);
    expect(summary(await board(ana, { metric: 'weekly_attendance' }))).toEqual([
      'beto:1:2',
      'ana:2:1',
    ]);
  });

  it('racha: la de Forja, con una sesión verificada dentro de la racha', async () => {
    const streak = (userId: string, streakDays: number, startedOn: string, evaluatedOn: string) =>
      prisma.userStats.create({
        data: {
          userId,
          streakDays,
          streakStartedOn: toDbDate(startedOn),
          lastEvaluatedOn: toDbDate(evaluatedOn),
        },
      });
    const viewer = await user('viewer');
    const ana = await user('ana');
    const beto = await user('beto');
    const caro = await user('caro');
    await streak(ana, 9, '2026-12-07', '2026-12-15');
    await workout(ana);
    // Verificado antes de que empezara la racha.
    await streak(beto, 5, '2026-12-11', '2026-12-15');
    await workout(beto, { at: lastWeek });
    // Nadie la evaluó en días: puede estar cortada.
    await streak(caro, 60, '2026-10-15', '2026-12-12');
    await workout(caro, { at: lastWeek });
    // La propia se pone al día sola.
    await workout(viewer);
    await prisma.dailyActivity.create({
      data: { userId: viewer, date: toDbDate('2026-12-15'), sessions: 1, state: 'trained' },
    });

    const result = await board(viewer, { metric: 'streak' });
    const stats = await prisma.userStats.findUniqueOrThrow({ where: { userId: viewer } });
    expect(stats.streakDays).toBeGreaterThan(0);
    expect(summary(result)).toEqual(['ana:1:9', `viewer:2:${stats.streakDays}`]);
  });

  it('cámara y ELO: sin intentos sospechosos ni ratings sin duelos', async () => {
    const ana = await user('ana');
    const beto = await user('beto');
    const attempt = (userId: string, slug: Slug, reps: number, flagged = false) =>
      prisma.duelAttempt.create({
        data: {
          userId,
          exerciseId: exerciseId(slug),
          reps,
          flagged,
          durationSec: 60,
          formScore: 90,
          repTimestamps: [],
          angleSummary: {},
          avgConfidence: 0.9,
          device: 'x',
          appVersion: '1',
          createdAt: new Date(thisWeek),
        },
      });
    await attempt(ana, 'flexiones', 30);
    await attempt(ana, 'flexiones', 41);
    await attempt(beto, 'flexiones', 99, true);
    await attempt(beto, 'sentadillas', 25);
    expect(summary(await board(ana, { metric: 'camera_pushups' }))).toEqual(['ana:1:41']);
    expect(summary(await board(ana, { metric: 'camera_squats' }))).toEqual(['beto:1:25']);

    await prisma.rating.createMany({
      data: [
        { userId: ana, exerciseId: exerciseId('flexiones'), elo: 1016, wins: 1 },
        { userId: ana, exerciseId: exerciseId('sentadillas'), elo: 984, losses: 1 },
        { userId: beto, exerciseId: exerciseId('flexiones') },
      ],
    });
    expect(summary(await board(ana, { metric: 'duel_elo' }))).toEqual(['ana:1:1016']);
  });

  it('alcances: amigos, gym, ciudad, país y mundo', async () => {
    const gym = await prisma.gym.create({
      data: { name: 'Hierro', address: 'x', city: 'Córdoba', country: 'Argentina', lat: 0, lng: 0 },
    });
    const viewer = await user('viewer', {
      gymId: gym.id,
      city: 'Córdoba',
      country: 'Argentina',
    });
    const people: Record<string, object> = {
      gymbro: { gymId: gym.id },
      vecina: { city: 'cordoba', country: 'argentina' },
      tocaya: { city: 'Córdoba', country: 'España' },
      porteno: { city: 'Buenos Aires', country: 'Argentina' },
      amigo: {},
      seguidor: {},
    };
    const ids: Record<string, string> = { viewer };
    for (const [name, data] of Object.entries(people)) ids[name] = await user(name, data);
    for (const id of Object.values(ids)) await workout(id, { lifts: { 'press-banca': 50 } });
    await prisma.follow.createMany({
      data: [
        { followerId: viewer, followingId: ids['amigo'] ?? '' },
        { followerId: ids['seguidor'] ?? '', followingId: viewer },
      ],
    });
    const names = async (scope: LeaderboardQuery['scope']) => {
      const { podium, rows, scopeName, athletes } = await board(viewer, { metric: 'bench', scope });
      const usernames = [...podium, ...rows].map((row) => row.user.username).sort();
      expect(athletes).toBe(usernames.length);
      return [scopeName, usernames];
    };
    expect(await names('friends')).toEqual([null, ['amigo', 'viewer']]);
    expect(await names('gym')).toEqual(['Hierro', ['gymbro', 'viewer']]);
    expect(await names('city')).toEqual(['Córdoba', ['vecina', 'viewer']]);
    expect(await names('country')).toEqual(['Argentina', ['porteno', 'vecina', 'viewer']]);
    expect((await names('world'))[1]).toHaveLength(7);

    for (const scope of ['gym', 'city', 'country'] as const) {
      expect(await board(ids['amigo'] ?? '', { metric: 'bench', scope })).toMatchObject({
        athletes: 0,
        scopeName: null,
        podium: [],
        rows: [],
        me: null,
      });
    }
  });

  it('pagina sin repetir, con empates, y tu fila aparece aunque no estés en la página', async () => {
    const weights = [100, 90, 90, 80, 70, 70, 70, 60, 50];
    const ids: string[] = [];
    for (const [index, kg] of weights.entries()) {
      const id = await user(`atleta${index}`);
      ids.push(id);
      await workout(id, { lifts: { 'press-banca': kg } });
    }
    const last = ids.at(-1) ?? '';
    const seen: string[] = [];
    const ranks: number[] = [];
    let cursor: string | undefined;
    let pages = 0;
    do {
      const page = await board(last, {
        metric: 'bench',
        limit: 2,
        ...(cursor ? { cursor } : {}),
      });
      expect(page.podium.map(({ rank }) => rank)).toEqual([1, 2, 2]);
      expect(page.me).toMatchObject({ rank: 9, value: 50, user: { username: 'atleta8' } });
      if (pages === 0) seen.push(...page.podium.map((row) => row.user.id));
      seen.push(...page.rows.map((row) => row.user.id));
      ranks.push(...page.rows.map(({ rank }) => rank));
      cursor = page.nextCursor ?? undefined;
      pages += 1;
    } while (cursor && pages < 10);
    expect(pages).toBe(3);
    expect(ranks).toEqual([4, 5, 5, 5, 8, 9]);
    expect([...seen].sort()).toEqual([...ids].sort());
  });

  it('el snapshot semanal se toma una vez y muestra cuánto se movió cada uno', async () => {
    const ana = await user('ana', { city: 'Rosario', country: 'Argentina' });
    const beto = await user('beto', { city: 'Rosario', country: 'Argentina' });
    const caro = await user('caro', { city: 'Lima', country: 'Perú' });
    await workout(ana, { at: lastWeek, lifts: { 'press-banca': 60 }, volumeKg: 60 });
    await workout(beto, { at: lastWeek, lifts: { 'press-banca': 100 }, volumeKg: 100 });
    await workout(caro, { at: lastWeek, lifts: { 'press-banca': 80 }, volumeKg: 80 });
    // De esta semana: aunque el job corra tarde, no entra en el snapshot de la anterior.
    await workout(ana, { lifts: { 'press-banca': 120 }, volumeKg: 120 });
    const dani = await user('dani');
    await workout(dani, { lifts: { 'press-banca': 10 }, volumeKg: 10 });

    const first = await job.run(now);
    expect(first).toEqual({ takenAt: '2026-12-14T02:59:00.000Z', rows: 12, skipped: false });
    expect(await job.run(now)).toMatchObject({ rows: 0, skipped: true });

    const deltas = ({ podium, rows }: Leaderboard) =>
      [...podium, ...rows].map(({ user: { username }, rankDelta }) => [username, rankDelta]);
    expect(deltas(await board(ana, { metric: 'bench' }))).toEqual([
      ['ana', 2],
      ['beto', -1],
      ['caro', -1],
      ['dani', null],
    ]);
    // En la ciudad, Ana era segunda de dos.
    expect(deltas(await board(ana, { metric: 'bench', scope: 'city' }))).toEqual([
      ['ana', 1],
      ['beto', -1],
    ]);
    expect((await board(ana, { metric: 'weekly_volume' })).me).toMatchObject({
      rank: 1,
      rankDelta: 2,
    });

    // Dos meses después, el snapshot viejo se borra.
    await job.run(new Date('2027-02-16T12:00:00.000Z'));
    expect(
      await prisma.leaderboardSnapshot.count({ where: { takenAt: new Date(first.takenAt) } }),
    ).toBe(0);
  });

  it('la semana cierra el domingo a las 23:59 de Buenos Aires', () => {
    const before = { monday: '2026-12-07', takenAt: new Date('2026-12-14T02:59:00.000Z') };
    const after = { monday: '2026-12-14', takenAt: new Date('2026-12-21T02:59:00.000Z') };
    expect(lastClosedWeek(new Date('2026-12-21T02:58:59.000Z'))).toEqual(before);
    expect(lastClosedWeek(new Date('2026-12-21T02:59:00.000Z'))).toEqual(after);
    expect(lastClosedWeek(new Date('2026-12-21T03:00:00.000Z'))).toEqual(after);
  });

  it('los endpoints: con sesión, con el secreto del cron y con entradas inválidas', async () => {
    const http = () => request(app.getHttpServer());
    const registered = await http()
      .post('/auth/register')
      .set('X-Forwarded-For', '10.23.0.1')
      .send({
        email: 'ana@example.com',
        password: 'una-clave-larga-1',
        username: 'ana',
        displayName: 'Ana',
        timezone: 'UTC',
      })
      .expect(201);
    const token = (registered.body as AuthResponse).tokens.accessToken;
    const get = (query: string) =>
      http().get(`/leaderboards?${query}`).set('Authorization', `Bearer ${token}`);

    await http().get('/leaderboards?metric=bench&scope=world').expect(401);
    const ok = await get('metric=bench&scope=world').expect(200);
    expect(leaderboardSchema.parse(ok.body)).toMatchObject({ athletes: 0, me: null });
    await get('metric=curl&scope=world').expect(400);
    await get('metric=bench&scope=world&cursor=nada').expect(400);

    await http().post('/internal/jobs/leaderboards').expect(401);
    await http()
      .post('/internal/jobs/leaderboards')
      .set('Authorization', `Bearer ${cronSecret}`)
      .expect(200);
  });

  it('con 1.000 atletas, cada combinación responde en menos de 300 ms', async () => {
    const viewer = await user('viewer', { city: 'Rosario', country: 'Argentina' });
    const gym = await prisma.gym.create({
      data: { name: 'x', address: 'x', city: 'Rosario', country: 'Argentina', lat: 0, lng: 0 },
    });
    await prisma.user.update({ where: { id: viewer }, data: { gymId: gym.id } });
    await prisma.$executeRaw`
      INSERT INTO "User" (id, email, "passwordHash", username, "displayName", city, country, "gymId", "updatedAt")
      SELECT gen_random_uuid(), 'u' || n || '@example.com', 'x', 'u' || n, 'U' || n, 'Rosario',
        'Argentina', CASE WHEN n % 5 = 0 THEN ${gym.id}::uuid END, NOW()
      FROM generate_series(1, 1000) n`;
    await prisma.$executeRaw`
      INSERT INTO "Follow" ("followerId", "followingId")
      SELECT ${viewer}::uuid, id FROM "User" WHERE id <> ${viewer}::uuid LIMIT 300`;
    await prisma.$executeRaw`
      INSERT INTO "WorkoutSession" (id, "userId", title, status, "startedAt", "durationSec", "volumeKg", verified)
      SELECT gen_random_uuid(), u.id, 'x', 'finished',
        ${now.toISOString()}::timestamp - n * INTERVAL '1 day', 3600, 1000 + n, TRUE
      FROM "User" u, generate_series(0, 19) n`;
    await prisma.$executeRaw`
      INSERT INTO "WorkoutSet" (id, "sessionId", "exerciseId", "order", "weightKg", reps, "completedAt")
      SELECT gen_random_uuid(), s.id, e.id, 0, 40 + FLOOR(RANDOM() * 160), 5, s."startedAt"
      FROM "WorkoutSession" s, "Exercise" e
      WHERE e.slug IN ('press-banca', 'sentadilla', 'peso-muerto')`;
    await prisma.$executeRaw`ANALYZE`;
    await job.run(now);

    const slow: string[] = [];
    for (const metric of leaderboardMetrics) {
      for (const period of leaderboardMetricPeriods[metric]) {
        for (const scope of leaderboardScopes) {
          const start = performance.now();
          await board(viewer, { metric, scope, period });
          const ms = Math.round(performance.now() - start);
          if (ms >= 300) slow.push(`${metric}/${period}/${scope}: ${ms} ms`);
        }
      }
    }
    expect(slow).toEqual([]);
  }, 60_000);
});
