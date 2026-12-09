import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // Las migraciones no funcionan con el pooler en modo transacción: usan DIRECT_URL si existe.
  // `prisma generate` corre al instalar, cuando todavía puede no haber base configurada.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || '' },
});
