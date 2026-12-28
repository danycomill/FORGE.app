import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  apiErrorSchema,
  authResponseSchema,
  finishWorkoutResponseSchema,
  gymSchema,
  gymsResponseSchema,
  myGymResponseSchema,
  myRecordsResponseSchema,
  userProfileSchema,
  workoutListSchema,
  workoutSchema,
  type Gym,
  type Workout,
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
  slug: 'prueba-gyms-press',
  name: 'Press (prueba gyms)',
  muscleGroup: 'chest',
  equipment: 'barbell',
  trackingType: 'weight_reps',
} as const;

// En el medio del Atlántico sur: lejos de los gyms del seed.
const origin = { lat: -40, lng: -20 };
/** Un punto a tantos metros al norte del origen. */
const north = (metres: number) => ({ lat: origin.lat + metres / 111_195, lng: origin.lng });

describe('Gyms y check-in', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let exerciseId = '';
  let ip = '';
  let testNumber = 0;
  let ana: Session;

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
    ip = `10.10.${testNumber}.1`;
    // Vaciar User en cascada también vacía Gym, por su creador.
    await truncate();
    ana = await signUp('ana');
  });

  afterAll(async () => {
    await truncate();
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
      patch: (url: string, body: object) => auth(http().patch(url)).send(body),
    };
  }

  async function signUp(username: string): Promise<Session> {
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

  const gymInput = (name: string, metres = 0, extra: object = {}) => ({
    name,
    address: 'Cabildo 2000',
    city: 'Buenos Aires',
    country: 'Argentina',
    ...north(metres),
    ...extra,
  });

  const createGym = async (name: string, metres = 0, extra: object = {}): Promise<Gym> =>
    gymSchema.parse(
      (
        await as(ana)
          .post('/gyms', gymInput(name, metres, extra))
          .expect(201)
      ).body,
    );

  const search = async (query: string): Promise<Gym[]> =>
    gymsResponseSchema.parse((await as(ana).get(`/gyms?${query}`).expect(200)).body).items;

  const start = async (body: object): Promise<Workout> =>
    workoutSchema.parse((await as(ana).post('/workouts', body).expect(201)).body);

  const setMyGym = (gymId: string | null) => as(ana).put('/me/gym', { gymId });

  const chooseGym = async (gymId: string | null) =>
    myGymResponseSchema.parse((await setMyGym(gymId).expect(200)).body);

  const myProfile = async () =>
    userProfileSchema.parse((await as(ana).get(`/users/${ana.userId}`).expect(200)).body);

  describe('gyms', () => {
    it('busca por nombre, dirección o ciudad, sin acentos y palabra por palabra', async () => {
      const nunez = await createGym('SmartFit Núñez');
      const palermo = await createGym('SmartFit Palermo', 500, { address: 'Honduras 4000' });
      await createGym('Megatlon', 900, { city: 'Córdoba' });

      const names = async (q: string) =>
        (await search(`query=${encodeURIComponent(q)}`)).map((gym) => gym.name);
      expect(await names('smartfit')).toEqual([nunez.name, palermo.name]);
      expect(await names('NUNEZ smart')).toEqual([nunez.name]);
      expect(await names('honduras')).toEqual([palermo.name]);
      expect(await names('cordoba')).toEqual(['Megatlon']);
      expect(await names('smartfit córdoba')).toEqual([]);
      expect(await names('%')).toEqual([]);
      expect((await search(''))[0]).not.toHaveProperty('distanceM');
    });

    it('con near ordena por distancia y la devuelve', async () => {
      await createGym('Lejos', 5000);
      await createGym('Cerca', 200);
      const { lat, lng } = origin;
      expect(await search(`near=${lat},${lng}`)).toMatchObject([
        { name: 'Cerca', distanceM: 200 },
        { name: 'Lejos', distanceM: 5000 },
      ]);
      expect(await search(`near=${lat},${lng}&query=lejos`)).toMatchObject([{ name: 'Lejos' }]);
      await as(ana).get('/gyms?near=aca').expect(400);
      await http().get('/gyms').set('X-Forwarded-For', ip).expect(401);
    });

    it('no repite un gym con el mismo nombre al lado, tampoco con dos toques seguidos', async () => {
      const twice = await Promise.all([
        as(ana).post('/gyms', gymInput('Iron Club')),
        as(ana).post('/gyms', gymInput('íron club', 50)),
      ]);
      expect(twice.map((res) => res.status).sort()).toEqual([201, 409]);
      const repeated = twice.find((res) => res.status === 409);
      expect(errorCode(repeated?.body)).toBe('GYM_ALREADY_EXISTS');
      // Otra sede de la misma cadena, o un vecino con otro nombre, sí.
      await createGym('Iron Club', 2000);
      await createGym('Otro Club', 20);
      await as(ana).post('/gyms', gymInput('X')).expect(400);
      await as(ana)
        .post('/gyms', gymInput('Sin lugar', 0, { lat: 91 }))
        .expect(400);
    });

    it('elige mi gym, lo cambia y lo quita', async () => {
      const gym = await createGym('Iron Club');
      expect((await chooseGym(gym.id)).gym).toEqual(gym);
      expect((await myProfile()).gym).toEqual(gym);
      expect((await chooseGym(null)).gym).toBeNull();
      await setMyGym(randomUUID()).expect(404);
      await as(ana).put('/me/gym', {}).expect(400);
    });

    it('la ciudad y el país del perfil siguen al gym hasta que los escribo yo', async () => {
      const palermo = await createGym('Iron Club');
      const bogota = { city: 'Bogotá', country: 'Colombia' };
      const chapinero = await createGym('Body Tech', 500, bogota);

      expect(await chooseGym(palermo.id)).toMatchObject({
        city: 'Buenos Aires',
        country: 'Argentina',
      });
      expect(await chooseGym(chapinero.id)).toMatchObject(bogota);
      expect(await myProfile()).toMatchObject(bogota);
      expect(await chooseGym(null)).toMatchObject(bogota);

      await as(ana).patch('/me', { city: 'La Plata', country: 'Argentina' }).expect(200);
      expect(await chooseGym(palermo.id)).toMatchObject({ city: 'La Plata' });
    });
  });

  describe('check-in', () => {
    it('a 50 m verifica y a 400 m no', async () => {
      const gym = await createGym('Iron Club');
      const near = await start({ location: north(50) });
      expect(near).toMatchObject({
        verified: true,
        gymId: gym.id,
        gymName: 'Iron Club',
        checkinDistanceM: 50,
      });
      await prisma.workoutSession.deleteMany();
      const far = await start({ location: north(400) });
      expect(far).toMatchObject({
        verified: false,
        gymId: null,
        gymName: null,
        checkinDistanceM: 400,
      });
    });

    it('el límite es de 150 m, y lejos de todo no guarda ni la distancia', async () => {
      await createGym('Iron Club');
      const check = async (metres: number) => {
        await prisma.workoutSession.deleteMany();
        const { verified, checkinDistanceM } = await start({ location: north(metres) });
        return [verified, checkinDistanceM];
      };
      expect(await check(150)).toEqual([true, 150]);
      expect(await check(152)).toEqual([false, 152]);
      expect(await check(3000)).toEqual([false, null]);
    });

    it('vale en cualquier gym cargado, y entre dos cercanos elige el mío', async () => {
      const mine = await createGym('El mío');
      const other = await createGym('El de al lado', 100);
      await setMyGym(mine.id).expect(200);
      expect(await start({ location: north(90) })).toMatchObject({ gymId: mine.id });
      await prisma.workoutSession.deleteMany();
      expect(await start({ location: north(200), gymId: mine.id })).toMatchObject({
        gymId: other.id,
        verified: true,
      });
    });

    it('sin ubicación no verifica, aunque mande el gym', async () => {
      const gym = await createGym('Iron Club');
      expect(await start({ gymId: gym.id })).toMatchObject({
        gymId: gym.id,
        verified: false,
        checkinDistanceM: null,
      });
      await as(ana)
        .post('/workouts', { location: { lat: 200, lng: 0 } })
        .expect(400);
    });

    it('el entreno verificado deja verificados sus récords, el día y la lista', async () => {
      await createGym('Iron Club');
      const workout = await start({ location: north(10) });
      await as(ana)
        .put(`/workouts/${workout.id}/sets/${randomUUID()}`, {
          exerciseId,
          order: 0,
          weightKg: 80,
          reps: 5,
          completedAt: new Date().toISOString(),
        })
        .expect(200);
      const { workout: finished } = finishWorkoutResponseSchema.parse(
        (await as(ana).post(`/workouts/${workout.id}/finish`).expect(200)).body,
      );
      expect(finished).toMatchObject({ verified: true, gymName: 'Iron Club' });

      const records = myRecordsResponseSchema.parse(
        (await as(ana).get('/me/records').expect(200)).body,
      );
      expect(records.items.length).toBeGreaterThan(0);
      expect(records.items.every((record) => record.verified)).toBe(true);
      const [day] = await prisma.dailyActivity.findMany({ where: { userId: ana.userId } });
      expect(day?.verified).toBe(true);
      const list = workoutListSchema.parse(
        (await as(ana).get(`/users/${ana.userId}/workouts`).expect(200)).body,
      );
      expect(list.items).toMatchObject([{ verified: true, gymName: 'Iron Club' }]);
    });
  });
});
