import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  areaM2,
  createRunResponseSchema,
  gymWarSchema,
  isInTerritory,
  myTerritorySchema,
  runLeagueBoardSchema,
  runListSchema,
  zoneAt,
  zoneCenter,
  territoryMapSchema,
  territoryWorldSchema,
  type CreateRunRequest,
} from '@forge/shared';
import { randomUUID } from 'node:crypto';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL ??= 'postgresql://forge:forge@localhost:5432/forge';
process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-'.padEnd(40, 'x');

import { AppModule } from '../src/app.module';
import { TerritoryService } from '../src/modules/territory/territory.service';
import { shieldZones } from '../src/modules/territory/territory.sql';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

/** Un miércoles al mediodía en Buenos Aires. */
const now = new Date('2026-12-16T15:00:00.000Z');
const after = (days: number) => new Date(now.getTime() + days * 86_400_000);
/** Celdas en fila, para no depender del mapa. */
const row = (from: number, count: number) =>
  Array.from({ length: count }, (_, i) => `${-30000 + from + i}_-30000`);

const areaOf = (zone: string) => Math.round(areaM2([zone]));

describe('Territorio', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let territory: TerritoryService;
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
    territory = app.get(TerritoryService);
  });

  beforeEach(async () => {
    testNumber += 1;
    await truncate();
  });

  afterAll(async () => {
    await truncate();
    await prisma.gym.deleteMany({ where: { address: 'Prueba territorio' } });
    await app.close();
  });

  async function user(username: string, gymId: string | null = null): Promise<string> {
    const { id } = await prisma.user.create({
      data: {
        username,
        displayName: username,
        email: `${username}@example.com`,
        passwordHash: 'x',
        weeklyGoal: 3,
        gymId,
      },
    });
    return id;
  }

  const gym = async (name: string) =>
    (
      await prisma.gym.create({
        data: {
          name,
          address: 'Prueba territorio',
          city: `Ciudad ${testNumber}`,
          country: 'Argentina',
          lat: -34.5,
          lng: -58.4,
        },
      })
    ).id;

  const run = (changes: Partial<CreateRunRequest> = {}): CreateRunRequest => ({
    id: randomUUID(),
    startedAt: now.toISOString(),
    durationSec: 1800,
    distanceM: 5000,
    zones: [],
    mocked: false,
    ...changes,
  });

  /** Corre y devuelve la respuesta, con el reloj una hora y media después de empezar. */
  const go = (userId: string, changes: Partial<CreateRunRequest>, at = now) =>
    territory.create(
      userId,
      run({ startedAt: at.toISOString(), ...changes }),
      new Date(at.getTime() + 5_400_000),
    );

  const box = (zones: string[]) => {
    const centers = zones.map(zoneCenter);
    const lats = centers.map(({ lat }) => lat);
    const lngs = centers.map(({ lng }) => lng);
    return {
      minLat: Math.min(...lats) - 0.001,
      maxLat: Math.max(...lats) + 0.001,
      minLng: Math.min(...lngs) - 0.001,
      maxLng: Math.max(...lngs) + 0.001,
    };
  };

  const owner = async (zone: string, at: Date) => {
    const { territories } = await territory.map(box([zone]), at);
    const found = territories.find(({ rings }) => isInTerritory(zoneCenter(zone), rings));
    return found && { ownerId: found.ownerId, heat: found.heat };
  };

  it('dos personas sin gym se roban terreno y el mapa muestra a quien corresponde', async () => {
    const [ana, beto] = [await user('ana'), await user('beto')];
    const [zone = ''] = row(0, 1);

    expect(await go(ana, { zones: [zone] })).toMatchObject({
      run: { capturedM2: areaOf(zone), stolenM2: 0, reinforcedM2: 0, counts: true },
      zones: [{ zone, result: 'captured' }],
    });
    // El mismo día no suma otra vez.
    expect((await go(ana, { zones: [zone] })).zones).toEqual([{ zone, result: 'reinforced' }]);
    expect(await owner(zone, now)).toEqual({ ownerId: ana, heat: 100 });

    // Ana la reforzó: con una vuelta no alcanza.
    await go(ana, { zones: [zone] }, after(1));
    expect((await go(beto, { zones: [zone] }, after(1))).zones).toEqual([
      { zone, result: 'contested' },
    ]);
    expect(await owner(zone, after(1))).toMatchObject({ ownerId: ana });
    expect((await go(beto, { zones: [zone] }, after(2))).zones).toEqual([
      { zone, result: 'stolen' },
    ]);
    expect(await owner(zone, after(2))).toMatchObject({ ownerId: beto });
    expect(await territory.mine(ana, after(2))).toMatchObject({ areaM2: 0 });
    expect(await territory.mine(beto, after(2))).toMatchObject({
      areaM2: areaOf(zone),
      league: 'spark',
    });

    // Ana conserva lo suyo: vuelve a encerrarla y la recupera.
    expect((await go(ana, { zones: [zone] }, after(3))).zones).toEqual([
      { zone, result: 'stolen' },
    ]);
  });

  it('se enfría a la mitad por semana y queda libre; el blindaje la frena', async () => {
    const mine = await gym('Propio');
    const ana = await user('ana', mine);
    const [zone = ''] = row(10, 1);
    await go(ana, { zones: [zone] });
    const saved = await prisma.zoneHeat.findFirstOrThrow({ where: { userId: ana } });
    expect((await owner(zone, new Date(saved.heatAt.getTime() + 7 * 86_400_000)))?.heat).toBe(50);
    expect(await owner(zone, after(24))).toBeUndefined();

    // En otro gym no blinda.
    await prisma.$transaction((tx) => shieldZones(tx, ana, randomUUID(), saved.heatAt));
    expect((await territory.mine(ana, after(1))).shieldedUntil).toBeNull();
    await prisma.$transaction((tx) => shieldZones(tx, ana, mine, saved.heatAt));
    expect((await owner(zone, new Date(saved.heatAt.getTime() + 2 * 86_400_000)))?.heat).toBe(100);
    expect((await territory.mine(ana, after(1))).shieldedUntil).not.toBeNull();
  });

  it('en auto, con ubicación simulada o con más terreno del posible no suma nada', async () => {
    const ana = await user('ana');
    const zones = row(20, 5);
    for (const cheat of [
      { mocked: true },
      { distanceM: 20_000 },
      { distanceM: 100 },
      { distanceM: 1000, zones: row(20, 200) },
      { startedAt: after(-9).toISOString() },
      { startedAt: after(1).toISOString() },
    ]) {
      const { run: saved, zones: result } = await go(ana, { zones, ...cheat });
      expect(saved).toMatchObject({ counts: false, capturedM2: 0 });
      expect(result).toEqual([]);
    }
    expect(await prisma.zoneHeat.count()).toBe(0);
    expect(await prisma.dailyActivity.count()).toBe(0);
    expect(await territory.mine(ana, now)).toMatchObject({ weekDistanceM: 0, weekRuns: 0 });
  });

  it('10 minutos cuentan para la racha, menos no, y repetir el envío no la duplica', async () => {
    const ana = await user('ana');
    await go(ana, { durationSec: 599, distanceM: 1500 });
    expect(await prisma.dailyActivity.count()).toBe(0);

    const input = run({ durationSec: 600, distanceM: 1500, zones: row(30, 3) });
    const first = await territory.create(ana, input, now);
    // Empezó "ahora": con el reloj en su inicio todavía no pudo terminar.
    expect(first.run.counts).toBe(false);
    const good = { ...input, id: randomUUID() };
    const later = new Date(now.getTime() + 600_000);
    const [one, two] = await Promise.all([
      territory.create(ana, good, later),
      territory.create(ana, good, later),
    ]);
    expect([one.run, two.run]).toEqual([one.run, one.run]);
    expect(await prisma.dailyActivity.findMany()).toMatchObject([
      { userId: ana, state: 'trained', sessions: 0 },
    ]);
    expect(await territory.mine(ana, now)).toMatchObject({ weekDistanceM: 3000, weekRuns: 2 });
    await expect(territory.create(await user('beto'), good, later)).rejects.toThrow();
  });

  it('la liga junta a quienes corrieron parecido la semana pasada', async () => {
    const [ana, beto, caro, quieto] = [
      await user('ana'),
      await user('beto'),
      await user('caro'),
      await user('quieto'),
    ];
    await go(caro, { distanceM: 12_000, durationSec: 4000 }, after(-7));
    for (const [who, meters] of [
      [ana, 4000],
      [beto, 6000],
      [caro, 9000],
    ] as const) {
      await go(who, { distanceM: meters, durationSec: 3000 }, after(-1));
    }
    const board = async (who: string) => {
      const { league, rows } = await territory.league(who, now);
      return {
        league,
        rows: rows.map(({ rank, user, distanceM }) => [rank, user.username, distanceM]),
      };
    };
    expect(await board(ana)).toEqual({
      league: 'spark',
      rows: [
        [1, 'beto', 6000],
        [2, 'ana', 4000],
      ],
    });
    expect(await board(quieto)).toEqual(await board(ana));
    expect(await board(caro)).toEqual({ league: 'flame', rows: [[1, 'caro', 9000]] });
  });

  it('un gym de 5 corredores le gana a uno de 50 y con menos de 3 no compite', async () => {
    const [chico, grande, solo] = [await gym('Chico'), await gym('Grande'), await gym('Solo')];
    const team = async (gymId: string, size: number, each: number, from: number) => {
      const ids = await Promise.all(
        Array.from({ length: size }, (_, i) => user(`${gymId.slice(0, 8)}${i}`, gymId)),
      );
      await prisma.run.createMany({
        data: ids.map((userId) => ({
          id: randomUUID(),
          userId,
          startedAt: now,
          date: new Date('2026-12-16'),
          durationSec: 1800,
          distanceM: 5000,
          counts: true,
        })),
      });
      await prisma.zoneHeat.createMany({
        data: ids.flatMap((userId, i) =>
          row(from + i * each, each).map((zone) => ({
            zone,
            userId,
            heat: 100,
            heatAt: now,
            lastOn: new Date('2026-12-16'),
            ...zoneCenter(zone),
          })),
        ),
      });
      return ids;
    };
    const [ana = ''] = await team(chico, 5, 6, 1000);
    await team(grande, 50, 2, 2000);
    await team(solo, 1, 40, 4000);
    const [zone = ''] = row(1000, 1);

    const war = gymWarSchema.parse(await territory.gymWar(ana, now));
    expect(
      war.gyms.map(({ name, rank, areaM2: total, areaPerRunnerM2 }) => [
        name,
        rank,
        Math.round(total / areaOf(zone)),
        Math.round(areaPerRunnerM2 / areaOf(zone)),
      ]),
    ).toEqual([
      ['Chico', 1, 30, 6],
      ['Grande', 2, 100, 2],
      ['Solo', null, 40, 40],
    ]);
    expect(war.gyms.map(({ isMine }) => isMine)).toEqual([true, false, false]);
    expect(await territory.gymWar(await user('suelto'), now)).toMatchObject({
      city: null,
      gyms: [],
    });
  });

  it('de lejos junta lo conquistado por lugar, con quién manda en cada uno', async () => {
    const now = new Date();
    const [ana, beto, caro] = [await user('ana'), await user('beto'), await user('caro')];
    const palermo = { lat: -34.58, lng: -58.42 };
    const near = zoneAt({ lat: -34.581, lng: -58.43 });
    const rosario = zoneAt({ lat: -32.95, lng: -60.65 });
    const madrid = zoneAt({ lat: 40.42, lng: -3.7 });
    const own = (userId: string, zone: string, heat = 100, heatAt = now) =>
      prisma.zoneHeat.create({
        data: { zone, userId, heat, heatAt, lastOn: now, ...zoneCenter(zone) },
      });
    await own(ana, zoneAt(palermo));
    await own(ana, near);
    // Con menos grados no es suya, y lo que se enfrió no es de nadie.
    await own(beto, near, 50);
    await own(beto, rosario);
    await own(caro, madrid);
    await own(
      caro,
      zoneAt({ lat: 35.68, lng: 139.7 }),
      100,
      new Date(now.getTime() - 90 * 86_400_000),
    );

    const everywhere = { minLat: -85, maxLat: 85, minLng: -180, maxLng: 180 };
    const far = territoryWorldSchema.parse(await territory.world({ ...everywhere, step: 32 }, now));
    expect(far).toMatchObject({ people: 3, leaders: [{ ownerId: ana }, {}, {}] });
    expect(far.spots).toHaveLength(2);
    // El punto cae donde más hay, no entre las dos ciudades.
    expect(far.spots[0]).toMatchObject({ people: 2, places: 2, leaderId: ana });
    expect(far.spots[0]?.center.lat).toBeCloseTo(-34.58, 1);
    expect(far.areaM2).toBe(far.spots.reduce((total, spot) => total + spot.areaM2, 0));
    expect(far.owners.map(({ id }) => id).sort()).toEqual([ana, beto, caro].sort());

    const country = await territory.world(
      { minLat: -36, maxLat: -32, minLng: -62, maxLng: -57, step: 1 },
      now,
    );
    expect(country.spots.map(({ leaderId, places }) => [leaderId, places])).toEqual([
      [ana, 1],
      [beto, 1],
    ]);
    expect(
      await territory.world({ minLat: 0, maxLat: 1, minLng: 0, maxLng: 1, step: 1 }, now),
    ).toEqual({ areaM2: 0, people: 0, spots: [], leaders: [], owners: [] });
  });

  describe('por HTTP', () => {
    const http = () => request(app.getHttpServer());
    const ip = () => `10.30.${testNumber}.1`;

    async function signUp(username: string) {
      const res = await http()
        .post('/auth/register')
        .set('X-Forwarded-For', ip())
        .send({
          email: `${username}@example.com`,
          password: 'una-clave-segura',
          username,
          displayName: username,
        })
        .expect(201);
      const { tokens } = res.body as { tokens: { accessToken: string } };
      return (req: request.Test) =>
        req.set('Authorization', `Bearer ${tokens.accessToken}`).set('X-Forwarded-For', ip());
    }

    it('acepta la carrera más larga que puede mandar el teléfono', async () => {
      const auth = await signUp('maraton');
      const body = run({
        startedAt: new Date(Date.now() - 18_000_000).toISOString(),
        durationSec: 17_000,
        distanceM: 50_000,
        zones: Array.from({ length: 25_000 }, (_, i) => `-${130_000 + i}_-${45_000 + (i % 2)}`),
      });
      const res = await auth(http().post('/runs')).send(body).expect(201);
      expect(createRunResponseSchema.parse(res.body).zones).toHaveLength(25_000);
    });

    it('rechaza cualquier recorrido, y se puede borrar todo', async () => {
      const auth = await signUp('ana');
      const zone = zoneAt({ lat: -34.58, lng: -58.42 });
      const body = run({
        startedAt: new Date(Date.now() - 1_800_000).toISOString(),
        zones: [zone],
      });
      await auth(http().post('/runs'))
        .send({ ...body, points: [{ lat: -34.58, lng: -58.42 }] })
        .expect(400);
      expect(await prisma.run.count()).toBe(0);

      const res = await auth(http().post('/runs')).send(body).expect(201);
      expect(createRunResponseSchema.parse(res.body).run).toMatchObject({
        capturedM2: areaOf(zone),
      });
      const get = async (path: string) =>
        (await auth(http().get(path)).expect(200)).body as unknown;
      expect(runListSchema.parse(await get('/runs')).items).toHaveLength(1);
      const map = '/territory/map?minLat=-34.6&maxLat=-34.5&minLng=-58.5&maxLng=-58.4';
      expect(territoryMapSchema.parse(await get(map))).toMatchObject({
        territories: [{ areaM2: areaOf(zone), heat: 100, center: zoneCenter(zone) }],
        owners: [{ username: 'ana', gymName: null }],
      });
      await auth(http().get('/territory/map?minLat=-35&maxLat=-34&minLng=-59&maxLng=-58')).expect(
        400,
      );
      const world = '/territory/world?minLat=-85&maxLat=85&minLng=-180&maxLng=180';
      expect(territoryWorldSchema.parse(await get(`${world}&step=32`)).people).toBe(1);
      await auth(http().get(`${world}&step=0.1`)).expect(400);
      expect(myTerritorySchema.parse(await get('/territory/me'))).toMatchObject({
        areaM2: areaOf(zone),
      });
      expect(runLeagueBoardSchema.parse(await get('/territory/league')).rows).toHaveLength(1);

      await auth(http().delete('/territory/me')).expect(204);
      expect(await prisma.run.count()).toBe(0);
      expect(await prisma.zoneHeat.count()).toBe(0);
      await http().get('/territory/me').expect(401);
    });
  });
});
