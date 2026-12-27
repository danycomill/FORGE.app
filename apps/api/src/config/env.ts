import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Firma los access tokens (HS256). Cada entorno tiene el suyo y nunca se comparte.
  JWT_ACCESS_SECRET: z.string().min(32, 'tiene que tener al menos 32 caracteres'),
  // Protege los endpoints internos que llama Supabase Cron. Sin valor, esos endpoints responden 401.
  CRON_SECRET: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().min(32, 'tiene que tener al menos 32 caracteres').optional(),
  ),
  // Fotos en Supabase Storage (T-18). Sin las dos, subir fotos responde 503.
  SUPABASE_URL: z.preprocess((value) => (value === '' ? undefined : value), z.url().optional()),
  SUPABASE_SECRET_KEY: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().min(1).optional(),
  ),
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.url())),
});

export type Env = z.infer<typeof envSchema>;

/** Valida el entorno al arrancar. El mensaje nombra las variables pero nunca sus valores. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Variables de entorno inválidas:\n${details}`);
  }
  return result.data;
}
