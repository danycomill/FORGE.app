import { validateEnv } from './env';

const DATABASE_URL = 'postgresql://forge:forge@localhost:5432/forge';
const JWT_ACCESS_SECRET = 'x'.repeat(32);
const required = { DATABASE_URL, JWT_ACCESS_SECRET };

describe('validateEnv', () => {
  it('aplica los valores por defecto', () => {
    expect(validateEnv(required)).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      LOG_LEVEL: 'info',
      DATABASE_URL,
      JWT_ACCESS_SECRET,
      CORS_ORIGINS: [],
    });
  });

  it('convierte el puerto y separa los orígenes', () => {
    const env = validateEnv({
      ...required,
      PORT: '8080',
      CORS_ORIGINS: 'https://a.example, https://b.example',
    });
    expect(env.PORT).toBe(8080);
    expect(env.CORS_ORIGINS).toEqual(['https://a.example', 'https://b.example']);
  });

  it('falla si falta la base, nombrando la variable', () => {
    expect(() => validateEnv({ JWT_ACCESS_SECRET })).toThrow(/DATABASE_URL/);
  });

  it('exige un secreto de JWT largo sin mostrarlo', () => {
    const run = () => validateEnv({ DATABASE_URL, JWT_ACCESS_SECRET: 'corto-y-secreto' });
    expect(run).toThrow(/JWT_ACCESS_SECRET/);
    expect(run).not.toThrow(/corto-y-secreto/);
  });

  it('no filtra el valor de una variable inválida', () => {
    const run = () => validateEnv({ ...required, DATABASE_URL: 'mysql://user:secreto@host/db' });
    expect(run).toThrow(/DATABASE_URL/);
    expect(run).not.toThrow(/secreto/);
  });
});
