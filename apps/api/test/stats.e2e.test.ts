import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  addDays,
  forgeSchema,
  friendsTrainingResponseSchema,
  userStatsSchema,
  type UserStats,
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
import { fromDbDate, toDbDate } from '../src/common/db-date';
import { StatsService } from '../src/modules/stats/stats.service';
import { StreakJobService } from '../src/modules/stats/streak-job.service';
import { StreakService } from '../src/modules/stats/streak.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

/** Los básicos del muro. Si la base ya tiene el seed se usan esos y no se borran al final. */
const bigThree = [
  { slug: 'sentadilla', name: 'Sentadilla (prueba)', muscleGroup: 'quads' },
  { slug: 'press-banca', name: 'Press de banca (prueba)', muscleGroup: 'chest' },
  { slug: 'peso-muerto', name: 'Peso muerto (prueba)', muscleGroup: 'back' },
] as const;

/** Mediodía UTC de un día. Las semanas de prueba empiezan el lunes 07/12 y el 14/12 de 2026. */
const noon = (date: string) => new Date(`${date}T12:00:00.000Z`);

describe('Racha y estadísticas', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let stats: StatsService;
  let streaks: StreakService;
  let job: StreakJobService;
  const exerciseIds: string[] = [];
  const createdSlugs: string[] = [];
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
    stats = app.get(StatsService);
    streaks = app.get(StreakService);
    job = app.get(StreakJobService);

    for (const data of bigThree) {
      let row = await prisma.exercise.findUnique({ where: { slug: data.slug } });
      if (!row) {
        row = await prisma.exercise.create({
          data: { ...data, equipment: 'barbell', trackingType: 'weight_reps' },
        });
        createdSlugs.push(data.slug);
      }
      exerciseIds.push(row.id);
    }
  });

  beforeEach(async () => {
    testNumber += 1;
    ip = `10.14.${testNumber}.1`;
    await truncate();
  });

  afterAll(async () => {
    await truncate();
    await prisma.exercise.deleteMany({ where: { slug: { in: createdSlugs } } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  async function user(username: string, data: object = {}): Promise<string> {
    const row = await prisma.user.create({
      data: {
        username,
        displayName: username,
        email: `${username}@example.com`,
        passwordHash: 'x',
        weeklyGoal: 3,
        ...data,
      },
    });
    return row.id;
  }

  async function train(userId: string, dates: string[], volumeKg = 1000): Promise<void> {
    await prisma.dailyActivity.createMany({
      data: dates.map((date) => ({
        userId,
        date: toDbDate(date),
        sessions: 1,
        volumeKg,
        state: 'trained' as const,
      })),
    });
  }

  async function lift(userId: string, kilos: number[], verified = true): Promise<void> {
    await prisma.personalRecord.createMany({
      data: kilos.map((value, index) => ({
        userId,
        exerciseId: exerciseIds[index]!,
        type: 'max_weight' as const,
        value,
        verified,
      })),
    });
  }

  describe('Forja', () => {
    it('coincide con un caso calculado a mano', async () => {
      const ana = await user('ana');
      await train(ana, ['2026-12-07', '2026-12-09', '2026-12-11'], 3000);
      await train(ana, ['2026-12-14'], 6000);
      await train(ana, ['2026-12-16'], 12_000);
      await prisma.workoutSession.createMany({
        data: ['2026-12-07', '2026-12-14', '2026-12-16'].map((date) => ({
          userId: ana,
          title: 'Entreno',
          status: 'finished' as const,
          verified: true,
          startedAt: noon(date),
        })),
      });

      // Miércoles 16/12. Racha desde el 07/12: 10 días. Últimos 7 días (10 al 16): 21.000 kg y 2
      // sesiones verificadas. 10 × 10 + 210 + 40 = 350°. Por día: (70 + 250) ÷ 7 = 45,7; faltan 150.
      const forge = forgeSchema.parse(await stats.forge(ana, noon('2026-12-16')));
      expect(forge).toEqual({
        streakDays: 10,
        longestStreak: 10,
        shields: 1,
        weeklyGoal: 3,
        trainedThisWeek: 2,
        temperature: 350,
        level: 'iron',
        heat: 'molten',
        nextLevel: 'steel',
        daysToNextLevel: 4,
        week: [
          { date: '2026-12-14', state: 'trained', intensity: 0.5, isToday: false },
          { date: '2026-12-15', state: 'rest', intensity: 0, isToday: false },
          { date: '2026-12-16', state: 'trained', intensity: 1, isToday: true },
          { date: '2026-12-17', state: null, intensity: 0, isToday: false },
          { date: '2026-12-18', state: null, intensity: 0, isToday: false },
          { date: '2026-12-19', state: null, intensity: 0, isToday: false },
          { date: '2026-12-20', state: null, intensity: 0, isToday: false },
        ],
      });
      // Abrir la app de nuevo no cambia nada, ni siquiera escribe en la base.
      const saved = await prisma.userStats.findUniqueOrThrow({ where: { userId: ana } });
      expect(await stats.forge(ana, noon('2026-12-16'))).toEqual(forge);
      expect(await prisma.userStats.findUniqueOrThrow({ where: { userId: ana } })).toEqual(saved);
    });

    it('tras una ausencia larga gasta los escudos semana a semana y después corta', async () => {
      const ana = await user('ana');
      await prisma.userStats.create({ data: { userId: ana, shields: 3 } });
      await train(ana, ['2026-11-02']);
      // Un entreno demasiado corto para contar: el día se congela y conserva lo que hizo.
      await prisma.dailyActivity.create({
        data: {
          userId: ana,
          date: toDbDate('2026-11-04'),
          sessions: 1,
          volumeKg: 500,
          state: 'rest',
        },
      });

      const result = await streaks.evaluate(ana, noon('2026-12-14'));
      expect(result).toMatchObject({ streakDays: 0, shields: 0, longestStreak: 25 });
      const days = await prisma.dailyActivity.findMany({
        where: { userId: ana },
        orderBy: { date: 'asc' },
      });
      const datesIn = (state: string) =>
        days.filter((day) => day.state === state).map((day) => fromDbDate(day.date));
      // Del 3 al 22 de noviembre, tres semanas; el viernes de la cuarta ya no llegaba a la meta.
      expect(datesIn('frozen')).toEqual(
        Array.from({ length: 20 }, (_, index) => addDays('2026-11-03', index)),
      );
      expect(datesIn('broken')).toEqual(['2026-11-27']);
      expect(result.activity.get('2026-11-04')).toEqual({
        state: 'frozen',
        sessions: 1,
        volumeKg: 500,
      });
      expect(days.find((day) => fromDbDate(day.date) === '2026-11-04')).toMatchObject({
        sessions: 1,
        state: 'frozen',
      });
    });

    it('dos evaluaciones a la vez gastan un solo escudo', async () => {
      const ana = await user('ana');
      await train(ana, ['2026-12-07']);
      const results = await Promise.all([
        streaks.evaluate(ana, noon('2026-12-14')),
        streaks.evaluate(ana, noon('2026-12-14')),
      ]);
      expect(results.map((r) => r.shields)).toEqual([0, 0]);
      expect(results.map((r) => r.streakDays)).toEqual([7, 7]);
      expect(await prisma.dailyActivity.count({ where: { userId: ana, state: 'frozen' } })).toBe(6);

      // La semana siguiente, sin escudos, se corta.
      const next = await streaks.evaluate(ana, noon('2026-12-21'));
      expect(next).toMatchObject({ streakDays: 0, shields: 0, longestStreak: 11 });
      expect(next.activity.get('2026-12-18')?.state).toBe('broken');
    });

    it('usa el día de la zona horaria del usuario', async () => {
      const bogota = await user('ana', { timezone: 'America/Bogota' });
      const utc = await user('beto');
      await train(bogota, ['2026-12-14']);
      await train(utc, ['2026-12-14']);
      // 02:00 UTC del 16: en Bogotá todavía es 15 y ese día sigue abierto.
      const now = new Date('2026-12-16T02:00:00Z');
      expect(await streaks.evaluate(bogota, now)).toMatchObject({
        today: '2026-12-15',
        streakDays: 1,
      });
      expect(await streaks.evaluate(utc, now)).toMatchObject({
        today: '2026-12-16',
        streakDays: 2,
      });
    });

    it('un entreno que cruza la medianoche salva el día en que empezó', async () => {
      const ana = await user('ana');
      await prisma.userStats.create({ data: { userId: ana, shields: 0 } });
      await train(ana, ['2026-12-07']);
      const session = await prisma.workoutSession.create({
        data: { userId: ana, title: 'Noche', startedAt: new Date('2026-12-11T23:50:00Z') },
      });
      const now = new Date('2026-12-12T00:05:00Z');
      expect((await streaks.evaluate(ana, now)).streakDays).toBe(4);

      await prisma.workoutSession.update({
        where: { id: session.id },
        data: { status: 'finished' },
      });
      await train(ana, ['2026-12-11']);
      expect((await streaks.evaluate(ana, now)).streakDays).toBe(5);
    });
  });

  describe('estadísticas', () => {
    it('suma totales, calendario y muro de récords', async () => {
      const ana = await user('ana', { city: 'Buenos Aires' });
      await train(ana, ['2025-12-01', '2026-12-14']);
      await prisma.workoutSession.createMany({
        data: [
          { userId: ana, title: 'A', status: 'finished', volumeKg: 1500.5 },
          { userId: ana, title: 'B', status: 'finished', volumeKg: 500 },
          { userId: ana, title: 'C', status: 'discarded', volumeKg: 999 },
        ],
      });
      await lift(ana, [140, 100]);

      const result: UserStats = userStatsSchema.parse(
        await stats.userStats(ana, noon('2026-12-14')),
      );
      expect(result.totals).toEqual({ workouts: 2, volumeKg: 2000.5, trainingDays: 2 });
      // 10 × 1 día de racha + 1.000 kg ÷ 100 = 20°: Hierro frío.
      expect(result).toMatchObject({ today: '2026-12-14', level: 'iron', heat: 'cold' });
      expect(result.calendar).toContainEqual({
        date: '2026-12-14',
        state: 'trained',
        volumeKg: 1000,
        sessions: 1,
      });
      expect(result.calendar.map((day) => day.date)).not.toContain('2025-12-01');
      // Sin peso muerto no hay total ni percentil.
      expect(result.recordsWall).toEqual({
        squatKg: 140,
        benchKg: 100,
        deadliftKg: null,
        totalKg: null,
        cityTopPercent: null,
      });
    });

    it('el percentil compara solo marcas verificadas de la misma ciudad', async () => {
      const city = { city: 'Buenos Aires', country: 'Argentina' };
      const ana = await user('ana', city);
      const strong = await user('beto', { ...city, city: 'buenos aires' });
      const weak = await user('caro', city);
      const weaker = await user('dani', city);
      const unverified = await user('eze', city);
      const elsewhere = await user('fede', { ...city, city: 'Córdoba' });
      await lift(ana, [140, 100, 180]);
      await lift(strong, [200, 150, 250]);
      await lift(weak, [60, 40, 80]);
      await lift(weaker, [50, 30, 70]);
      await lift(unverified, [300, 200, 350], false);
      await lift(elsewhere, [300, 200, 350]);

      const wall = async (id: string) =>
        (await stats.userStats(id, noon('2026-12-14'))).recordsWall;
      expect(await wall(ana)).toMatchObject({ totalKg: 420, cityTopPercent: 50 });
      expect(await wall(strong)).toMatchObject({ cityTopPercent: 25 });
      expect(await wall(unverified)).toMatchObject({ totalKg: 850, cityTopPercent: null });
    });
  });

  describe('amigos entrenando', () => {
    it('trae solo a quienes sigo, entrenando ahora, con su última serie marcada', async () => {
      const now = noon('2026-12-16');
      const ana = await user('ana');
      const [beto, caro, dani] = [await user('beto'), await user('caro'), await user('dani')];
      await prisma.follow.createMany({
        data: [beto, caro].map((followingId) => ({ followerId: ana, followingId })),
      });
      const start = (userId: string, hoursAgo: number) =>
        prisma.workoutSession.create({
          data: { userId, title: 'X', startedAt: new Date(now.getTime() - hoursAgo * 3_600_000) },
        });
      const live = await start(beto, 1);
      await start(caro, 30); // olvidado
      await start(dani, 1); // no lo sigo
      const set = (order: number, weightKg: number, completedAt: Date | null) => ({
        id: randomUUID(),
        sessionId: live.id,
        exerciseId: exerciseIds[0]!,
        order,
        weightKg,
        reps: 5,
        completedAt,
      });
      await prisma.workoutSet.createMany({
        data: [
          set(0, 100, new Date(now.getTime() - 600_000)),
          set(1, 110, new Date(now.getTime() - 60_000)),
          set(2, 120, null),
        ],
      });

      const { items } = friendsTrainingResponseSchema.parse(await stats.friendsTraining(ana, now));
      expect(items).toMatchObject([
        { user: { id: beto }, workoutId: live.id, gymName: null, lastSet: { weightKg: 110 } },
      ]);
    });
  });

  describe('job diario', () => {
    it('evalúa solo a quien tiene días pendientes y repetirlo no hace nada', async () => {
      const ana = await user('ana');
      await user('sin-entrenos');
      await train(ana, ['2026-12-07']);
      const now = noon('2026-12-14');
      expect(await job.run(now)).toEqual({ evaluated: 1, failed: 0, hasMore: false });
      expect(await prisma.userStats.findUniqueOrThrow({ where: { userId: ana } })).toMatchObject({
        streakDays: 7,
        shields: 0,
      });
      expect(await job.run(now)).toEqual({ evaluated: 0, failed: 0, hasMore: false });
    });

    it('exige el secreto del cron', async () => {
      const run = () => http().post('/internal/jobs/streaks').set('X-Forwarded-For', ip);
      await run().expect(401);
      await run().set('Authorization', 'Bearer otro').expect(401);
      const res = await run().set('Authorization', `Bearer ${cronSecret}`).expect(200);
      expect(res.body).toEqual({ evaluated: 0, failed: 0, hasMore: false });
    });
  });

  it('las rutas responden a un usuario nuevo y exigen sesión', async () => {
    const res = await http()
      .post('/auth/register')
      .set('X-Forwarded-For', ip)
      .send({
        email: 'nuevo@example.com',
        password: 'una-clave-segura',
        username: 'nuevo',
        displayName: 'Nuevo',
      })
      .expect(201);
    const { user: me, tokens } = res.body as {
      user: { id: string };
      tokens: { accessToken: string };
    };
    const get = (url: string) =>
      http()
        .get(url)
        .set('X-Forwarded-For', ip)
        .set('Authorization', `Bearer ${tokens.accessToken}`);

    const forge = forgeSchema.parse((await get('/me/forge').expect(200)).body);
    expect(forge).toMatchObject({ streakDays: 0, shields: 1, level: 'iron', weeklyGoal: 4 });
    userStatsSchema.parse((await get(`/users/${me.id}/stats`).expect(200)).body);
    expect((await get('/me/friends-training').expect(200)).body).toEqual({ items: [] });
    await get(`/users/${randomUUID()}/stats`).expect(404);
    await http().get('/me/forge').set('X-Forwarded-For', ip).expect(401);
  });
});
