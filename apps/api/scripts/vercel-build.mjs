import { execSync } from 'node:child_process';

const run = (command) => execSync(command, { stdio: 'inherit' });

run('pnpm --filter @forge/shared build');
run('pnpm run build');

// Los previews no migran: comparten proyecto con producción y podrían tocar su base.
if (process.env.VERCEL_ENV === 'production') {
  if (!process.env.DIRECT_URL) throw new Error('Falta DIRECT_URL para aplicar las migraciones.');
  run('pnpm run db:deploy');
}
