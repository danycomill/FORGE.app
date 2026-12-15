import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { apiErrorSchema, authResponseSchema, meSchema, type AuthResponse } from '@forge/shared';
import request from 'supertest';

// Estos tests usan un Postgres real con las migraciones aplicadas: en local, el de
// docker-compose.yml (`pnpm db:deploy`); en CI, el servicio del workflow.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL ??= 'postgresql://forge:forge@localhost:5432/forge';
process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-'.padEnd(40, 'x');

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

const ana = {
  email: 'Ana@Example.com',
  password: 'una-clave-segura',
  username: 'Ana.Fit',
  displayName: 'Ana',
};

describe('Auth', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.$executeRawUnsafe(
      'TRUNCATE "AuthAttempt", "RefreshToken", "User" RESTART IDENTITY CASCADE',
    );
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  async function register(body: object = ana): Promise<AuthResponse> {
    const res = await http().post('/auth/register').send(body).expect(201);
    return authResponseSchema.parse(res.body);
  }

  function errorCode(body: unknown): string {
    return apiErrorSchema.parse(body).error.code;
  }

  describe('registro', () => {
    it('crea la cuenta normalizada, devuelve tokens y no guarda la contraseña', async () => {
      const { user, tokens } = await register();
      expect(user).toMatchObject({
        email: 'ana@example.com',
        username: 'ana.fit',
        displayName: 'Ana',
      });
      expect(tokens.accessToken).toBeTruthy();
      expect(tokens.refreshToken).toBeTruthy();

      const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
      expect(stored.passwordHash).not.toContain(ana.password);

      const refresh = await prisma.refreshToken.findFirstOrThrow({ where: { userId: user.id } });
      expect(refresh.tokenHash).not.toBe(tokens.refreshToken);
    });

    it('rechaza un usuario repetido sin distinguir mayúsculas', async () => {
      await register();
      const res = await http()
        .post('/auth/register')
        .send({ ...ana, email: 'otra@example.com', username: 'ANA.FIT' })
        .expect(409);
      expect(errorCode(res.body)).toBe('USERNAME_TAKEN');
    });

    it('con un email repetido no confirma que la cuenta existe', async () => {
      await register();
      const res = await http()
        .post('/auth/register')
        .send({ ...ana, email: 'ANA@example.com', username: 'otra' })
        .expect(409);
      expect(errorCode(res.body)).toBe('ACCOUNT_UNAVAILABLE');
    });

    it('valida los datos con el error estándar', async () => {
      const res = await http()
        .post('/auth/register')
        .send({ ...ana, password: 'corta' })
        .expect(400);
      expect(errorCode(res.body)).toBe('VALIDATION_ERROR');
    });
  });

  describe('login', () => {
    it('entra con el email en cualquier combinación de mayúsculas', async () => {
      await register();
      const res = await http()
        .post('/auth/login')
        .send({ email: 'ANA@EXAMPLE.COM', password: ana.password })
        .expect(200);
      expect(authResponseSchema.parse(res.body).user.username).toBe('ana.fit');
    });

    it('responde 401 igual para contraseña errónea y email inexistente', async () => {
      await register();
      const wrongPassword = await http()
        .post('/auth/login')
        .send({ email: ana.email, password: 'otra-clave' })
        .expect(401);
      const unknownEmail = await http()
        .post('/auth/login')
        .send({ email: 'nadie@example.com', password: ana.password })
        .expect(401);

      expect(wrongPassword.body).toEqual(unknownEmail.body);
      expect(errorCode(wrongPassword.body)).toBe('INVALID_CREDENTIALS');
    });

    it('bloquea con 429 después de 5 fallos seguidos para el mismo email', async () => {
      await register();
      for (let i = 0; i < 5; i++) {
        await http().post('/auth/login').send({ email: ana.email, password: 'mala' }).expect(401);
      }
      const res = await http()
        .post('/auth/login')
        .send({ email: ana.email, password: ana.password })
        .expect(429);
      expect(errorCode(res.body)).toBe('RATE_LIMITED');
    });

    it('un login correcto borra los fallos anteriores del email', async () => {
      await register();
      for (let i = 0; i < 4; i++) {
        await http().post('/auth/login').send({ email: ana.email, password: 'mala' }).expect(401);
      }
      await http()
        .post('/auth/login')
        .send({ email: ana.email, password: ana.password })
        .expect(200);
      await http().post('/auth/login').send({ email: ana.email, password: 'mala' }).expect(401);
      await http()
        .post('/auth/login')
        .send({ email: ana.email, password: ana.password })
        .expect(200);
    });
  });

  describe('refresh y logout', () => {
    it('rota el refresh token: el nuevo sirve y el viejo no', async () => {
      const { tokens } = await register();
      const res = await http()
        .post('/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(200);
      const rotated = authResponseSchema.parse(res.body).tokens;
      expect(rotated.refreshToken).not.toBe(tokens.refreshToken);

      await http().post('/auth/refresh').send({ refreshToken: rotated.refreshToken }).expect(200);
    });

    it('si se reusa un token ya rotado, cierra toda la sesión', async () => {
      const { tokens } = await register();
      const res = await http()
        .post('/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(200);
      const rotated = authResponseSchema.parse(res.body).tokens;

      const reuse = await http()
        .post('/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(401);
      expect(errorCode(reuse.body)).toBe('INVALID_REFRESH_TOKEN');

      // El token legítimo también quedó revocado.
      await http().post('/auth/refresh').send({ refreshToken: rotated.refreshToken }).expect(401);
    });

    it('rechaza un token inexistente o vencido', async () => {
      const { tokens } = await register();
      await http().post('/auth/refresh').send({ refreshToken: 'no-existe' }).expect(401);

      await prisma.refreshToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
      await http().post('/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(401);
    });

    it('logout revoca la sesión y responde igual con un token desconocido', async () => {
      const { tokens } = await register();
      await http().post('/auth/logout').send({ refreshToken: tokens.refreshToken }).expect(204);
      await http().post('/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(401);
      await http().post('/auth/logout').send({ refreshToken: 'no-existe' }).expect(204);
    });

    it('logout cierra solo esa sesión, no las de otros dispositivos', async () => {
      const first = await register();
      const res = await http()
        .post('/auth/login')
        .send({ email: ana.email, password: ana.password })
        .expect(200);
      const second = authResponseSchema.parse(res.body).tokens;

      await http()
        .post('/auth/logout')
        .send({ refreshToken: first.tokens.refreshToken })
        .expect(204);
      await http().post('/auth/refresh').send({ refreshToken: second.refreshToken }).expect(200);
    });
  });

  describe('GET /me', () => {
    it('devuelve la cuenta con un access token válido', async () => {
      const { user, tokens } = await register();
      const res = await http()
        .get('/me')
        .set('Authorization', `Bearer ${tokens.accessToken}`)
        .expect(200);
      expect(meSchema.parse(res.body)).toEqual(user);
    });

    it.each([
      ['sin token', undefined],
      ['con un token inválido', 'Bearer no-es-un-jwt'],
      ['con otro esquema', 'Basic abc'],
    ])('responde 401 %s', async (_case, header) => {
      const req = http().get('/me');
      if (header) req.set('Authorization', header);
      const res = await req.expect(401);
      expect(errorCode(res.body)).toBe('UNAUTHORIZED');
    });
  });

  describe('PATCH /me', () => {
    it('guarda los datos del onboarding y deja igual lo que no viene', async () => {
      const { user, tokens } = await register();
      const res = await http()
        .patch('/me')
        .set('Authorization', `Bearer ${tokens.accessToken}`)
        .send({ weeklyGoal: 5, bodyweightKg: 82.5 })
        .expect(200);
      const updated = meSchema.parse(res.body);
      expect(updated).toEqual({ ...user, weeklyGoal: 5, bodyweightKg: 82.5 });

      const again = await http()
        .get('/me')
        .set('Authorization', `Bearer ${tokens.accessToken}`)
        .expect(200);
      expect(meSchema.parse(again.body)).toEqual(updated);
    });

    it('rechaza una meta semanal fuera de 3 a 6 con el error estándar', async () => {
      const { tokens } = await register();
      const res = await http()
        .patch('/me')
        .set('Authorization', `Bearer ${tokens.accessToken}`)
        .send({ weeklyGoal: 7 })
        .expect(400);
      expect(errorCode(res.body)).toBe('VALIDATION_ERROR');
    });

    it('responde 401 sin token', async () => {
      await http().patch('/me').send({ weeklyGoal: 4 }).expect(401);
    });
  });
});
