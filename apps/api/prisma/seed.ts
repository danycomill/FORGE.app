import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { createHash } from 'node:crypto';
import { PrismaClient } from '../src/generated/prisma/client';
import { exercises } from './seed-data/exercises';

/**
 * Seed idempotente: se puede correr las veces que haga falta.
 * - Ejercicios y gyms de ejemplo: en todos los entornos.
 * - Usuarios demo: solo fuera de producción (en Vercel, staging corre con NODE_ENV=production).
 */

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('Falta DATABASE_URL.');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

/** Gyms de ejemplo en Buenos Aires. Nombres inventados; las coordenadas son de cada barrio. */
const gyms = [
  {
    id: '6f1d2a3b-0001-4000-8000-000000000001',
    name: 'FORGE Demo Palermo',
    address: 'Av. Santa Fe 3200',
    city: 'Buenos Aires',
    country: 'Argentina',
    lat: -34.5875,
    lng: -58.4106,
  },
  {
    id: '6f1d2a3b-0001-4000-8000-000000000002',
    name: 'FORGE Demo Belgrano',
    address: 'Av. Cabildo 2000',
    city: 'Buenos Aires',
    country: 'Argentina',
    lat: -34.5601,
    lng: -58.4563,
  },
  {
    id: '6f1d2a3b-0001-4000-8000-000000000003',
    name: 'FORGE Demo Caballito',
    address: 'Av. Rivadavia 5000',
    city: 'Buenos Aires',
    country: 'Argentina',
    lat: -34.6186,
    lng: -58.4381,
  },
  {
    id: '6f1d2a3b-0001-4000-8000-000000000004',
    name: 'FORGE Demo Microcentro',
    address: 'Florida 500',
    city: 'Buenos Aires',
    country: 'Argentina',
    lat: -34.6011,
    lng: -58.3756,
  },
  {
    id: '6f1d2a3b-0001-4000-8000-000000000005',
    name: 'FORGE Demo Córdoba Centro',
    address: 'Bv. San Juan 300',
    city: 'Córdoba',
    country: 'Argentina',
    lat: -31.4201,
    lng: -64.1888,
  },
];

/** Contraseña de todos los usuarios demo. Solo existe en bases de desarrollo. */
const DEMO_PASSWORD = 'forge-demo-1234';

/** `lifts`: kg de banca, sentadilla y peso muerto. */
const demoUsers = [
  { username: 'ana.fit', displayName: 'Ana', gym: 0, weeklyGoal: 4, lifts: [50, 80, 95] },
  { username: 'tomi.lifts', displayName: 'Tomi', gym: 0, weeklyGoal: 5, lifts: [95, 130, 160] },
  { username: 'sofi.run', displayName: 'Sofi', gym: 1, weeklyGoal: 3, lifts: [42.5, 70, 85] },
  { username: 'nico.power', displayName: 'Nico', gym: 2, weeklyGoal: 6, lifts: [120, 170, 210] },
  { username: 'vale.strong', displayName: 'Vale', gym: 3, weeklyGoal: 4, lifts: [60, 100, 120] },
];

const liftSlugs = ['press-banca', 'sentadilla', 'peso-muerto'];

/** El mismo texto da siempre el mismo UUID: correr el seed otra vez no duplica entrenos. */
function stableId(text: string): string {
  const hex = createHash('sha256').update(text).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

async function seedExercises(): Promise<void> {
  for (const exercise of exercises) {
    await prisma.exercise.upsert({
      where: { slug: exercise.slug },
      create: exercise,
      update: exercise,
    });
  }
  console.log(`Ejercicios: ${exercises.length}`);
}

async function seedGyms(): Promise<void> {
  for (const gym of gyms) {
    await prisma.gym.upsert({ where: { id: gym.id }, create: gym, update: gym });
  }
  console.log(`Gyms: ${gyms.length}`);
}

async function seedDemoUsers(): Promise<void> {
  const passwordHash = await argon2.hash(DEMO_PASSWORD, {
    type: argon2.argon2id,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });

  const ids: string[] = [];
  for (const demo of demoUsers) {
    const data = {
      displayName: demo.displayName,
      gymId: gyms[demo.gym]?.id ?? null,
      city: gyms[demo.gym]?.city ?? null,
      country: 'Argentina',
      timezone: 'America/Argentina/Buenos_Aires',
      weeklyGoal: demo.weeklyGoal,
    };
    const user = await prisma.user.upsert({
      where: { email: `${demo.username}@demo.forge.local` },
      create: {
        ...data,
        email: `${demo.username}@demo.forge.local`,
        username: demo.username,
        passwordHash,
      },
      update: data,
    });
    await prisma.userStats.upsert({
      where: { userId: user.id },
      create: { userId: user.id },
      update: {},
    });
    ids.push(user.id);
  }

  // Todos siguen a todos, así el feed y Ligas · Amigos tienen gente.
  await prisma.follow.createMany({
    data: ids.flatMap((followerId) =>
      ids.filter((id) => id !== followerId).map((followingId) => ({ followerId, followingId })),
    ),
    skipDuplicates: true,
  });
  console.log(`Usuarios demo: ${ids.length} (contraseña: ${DEMO_PASSWORD})`);
}

/** Entrenos verificados de los últimos 14 días, para que Ligas tenga marcas de esta semana. */
async function seedDemoWorkouts(): Promise<void> {
  const found = await prisma.exercise.findMany({ where: { slug: { in: liftSlugs } } });
  const exerciseIds = liftSlugs.map((slug) => found.find((row) => row.slug === slug)?.id);
  let created = 0;
  for (const demo of demoUsers) {
    const user = await prisma.user.findUniqueOrThrow({ where: { username: demo.username } });
    for (let daysAgo = 0; daysAgo < 14; daysAgo++) {
      const startedAt = new Date(Date.now() - daysAgo * 86_400_000 - 2 * 3_600_000);
      const date = new Date(startedAt.getTime() - 3 * 3_600_000).toISOString().slice(0, 10);
      const day = new Date(`${date}T00:00:00.000Z`);
      // Entrena los primeros `weeklyGoal` días de cada semana, de lunes a domingo.
      if ((day.getUTCDay() + 6) % 7 >= demo.weeklyGoal) continue;
      const id = stableId(`${demo.username}:${date}`);
      if (await prisma.workoutSession.findUnique({ where: { id }, select: { id: true } })) continue;
      const sets = demo.lifts.flatMap((weightKg, index) => {
        const exerciseId = exerciseIds[index];
        const set = { order: index, weightKg, reps: 5, completedAt: startedAt };
        return exerciseId ? [{ ...set, id: stableId(`${id}:${index}`), exerciseId }] : [];
      });
      const volumeKg = sets.reduce((total, { weightKg, reps }) => total + weightKg * reps, 0);
      await prisma.workoutSession.create({
        data: {
          id,
          userId: user.id,
          gymId: user.gymId,
          title: 'Fuerza',
          status: 'finished',
          startedAt,
          endedAt: new Date(startedAt.getTime() + 3_600_000),
          durationSec: 3600,
          volumeKg,
          setsCount: sets.length,
          verified: true,
          checkinDistanceM: 20,
          sets: { create: sets },
        },
      });
      const activity = { sessions: 1, volumeKg, verified: true, state: 'trained' as const };
      await prisma.dailyActivity.upsert({
        where: { userId_date: { userId: user.id, date: day } },
        create: { ...activity, userId: user.id, date: day },
        update: {
          ...activity,
          sessions: { increment: 1 },
          volumeKg: { increment: volumeKg },
        },
      });
      created += 1;
    }
  }
  console.log(`Entrenos demo nuevos: ${created}`);
}

async function main(): Promise<void> {
  await seedExercises();
  await seedGyms();
  if (process.env.NODE_ENV === 'production') {
    console.log('Usuarios demo: omitidos en producción.');
  } else {
    await seedDemoUsers();
    await seedDemoWorkouts();
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
