import { validateEnv } from './env';

const DATABASE_URL = 'postgresql://forge:forge@localhost:5432/forge';

describe('validateEnv', () => {
  it('aplica los valores por defecto', () => {
    expect(validateEnv({ DATABASE_URL })).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      LOG_LEVEL: 'info',
      DATABASE_URL,
      CORS_ORIGINS: [],
    });
  });

  it('convierte el puerto y separa los orígenes', () => {
    const env = validateEnv({
      DATABASE_URL,
      PORT: '8080',
      CORS_ORIGINS: 'https://a.example, https://b.example',
    });
    expect(env.PORT).toBe(8080);
    expect(env.CORS_ORIGINS).toEqual(['https://a.example', 'https://b.example']);
  });

  it('falla si falta la base, nombrando la variable', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
  });

  it('no filtra el valor de una variable inválida', () => {
    const run = () => validateEnv({ DATABASE_URL: 'mysql://user:secreto@host/db' });
    expect(run).toThrow(/DATABASE_URL/);
    expect(run).not.toThrow(/secreto/);
  });
});
