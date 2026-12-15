import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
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

const demoUsers = [
  { username: 'ana.fit', displayName: 'Ana', gym: 0, weeklyGoal: 4 },
  { username: 'tomi.lifts', displayName: 'Tomi', gym: 0, weeklyGoal: 5 },
  { username: 'sofi.run', displayName: 'Sofi', gym: 1, weeklyGoal: 3 },
  { username: 'nico.power', displayName: 'Nico', gym: 2, weeklyGoal: 6 },
  { username: 'vale.strong', displayName: 'Vale', gym: 3, weeklyGoal: 4 },
];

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

async function main(): Promise<void> {
  await seedExercises();
  await seedGyms();
  if (process.env.NODE_ENV === 'production') {
    console.log('Usuarios demo: omitidos en producción.');
  } else {
    await seedDemoUsers();
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
