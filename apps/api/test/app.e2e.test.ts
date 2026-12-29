import { Body, ConflictException, Controller, Get, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { apiErrorSchema, healthResponseSchema } from '@forge/shared';
import { createZodDto } from 'nestjs-zod';
import request from 'supertest';
import { z } from 'zod';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL = 'postgresql://forge:forge@localhost:5432/forge';
process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-'.padEnd(40, 'x');
process.env.CORS_ORIGINS = 'https://permitido.example';

import { AppModule } from '../src/app.module';
import { Public } from '../src/modules/auth/public.decorator';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

class SampleDto extends createZodDto(z.object({ reps: z.number().int() })) {}

/** Rutas que existen solo en los tests, para ejercitar la configuración global. */
@Public()
@Controller('sample')
class SampleController {
  @Post()
  create(@Body() body: SampleDto): SampleDto {
    return body;
  }

  @Get('conflict')
  conflict(): never {
    throw new ConflictException({ error: { code: 'USERNAME_TAKEN', message: 'Ya existe.' } });
  }

  @Get('crash')
  crash(): never {
    throw new Error('detalle interno');
  }
}

describe('API base', () => {
  let app: NestExpressApplication;
  const queryRaw = jest.fn();

  beforeEach(async () => {
    queryRaw.mockReset().mockResolvedValue([{ ok: 1 }]);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [SampleController],
    })
      .overrideProvider(PrismaService)
      .useValue({ $queryRaw: queryRaw })
      .compile();

    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    setupApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET /health responde 200 con el contrato', async () => {
    const res = await http().get('/health').expect(200);
    expect(healthResponseSchema.parse(res.body)).toEqual({ status: 'ok' });
  });

  it('GET /health responde 503 si la base no contesta', async () => {
    queryRaw.mockRejectedValue(new Error('sin conexión'));
    const res = await http().get('/health').expect(503);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('SERVICE_UNAVAILABLE');
  });

  it('la política de privacidad se lee sin cuenta', async () => {
    const res = await http()
      .get('/privacidad')
      .expect(200)
      .expect('Content-Type', /text\/html/);
    expect(res.text).toContain('Tu recorrido exacto se queda en tu teléfono');
  });

  it('una ruta inexistente devuelve el error estándar', async () => {
    const res = await http().get('/no-existe').expect(404);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('NOT_FOUND');
  });

  it('valida el cuerpo con zod y nombra el campo', async () => {
    await http().post('/sample').send({ reps: 10 }).expect(201);
    const res = await http().post('/sample').send({ reps: 'diez' }).expect(400);
    const { error } = apiErrorSchema.parse(res.body);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toContain('reps');
  });

  it('un JSON roto devuelve 400 con el error estándar', async () => {
    const res = await http()
      .post('/sample')
      .set('Content-Type', 'application/json')
      .send('{"reps":')
      .expect(400);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('BAD_REQUEST');
  });

  it('respeta los códigos de error propios del dominio', async () => {
    const res = await http().get('/sample/conflict').expect(409);
    expect(res.body).toEqual({ error: { code: 'USERNAME_TAKEN', message: 'Ya existe.' } });
  });

  it('un error inesperado no filtra detalles', async () => {
    const res = await http().get('/sample/crash').expect(500);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('INTERNAL_ERROR');
    expect(res.text).not.toContain('detalle interno');
  });

  it('limita las solicitudes por IP, salvo /health', async () => {
    for (let i = 0; i < 120; i++) {
      await http().post('/sample').send({ reps: i }).expect(201);
    }
    const res = await http().post('/sample').send({ reps: 1 }).expect(429);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('RATE_LIMITED');
    await http().get('/health').expect(200);
  });

  it('manda headers de seguridad y CORS solo a orígenes permitidos', async () => {
    const allowed = await http().get('/health').set('Origin', 'https://permitido.example');
    expect(allowed.headers['x-content-type-options']).toBe('nosniff');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://permitido.example');

    const denied = await http().get('/health').set('Origin', 'https://otro.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('GET /p/:id es una página pública que abre la publicación en la app', async () => {
    const id = '0b6c6f3e-6a3b-4b8e-9d1a-2f4c5e6a7b8c';
    const res = await http()
      .get(`/p/${id}`)
      .expect(200)
      .expect('Content-Type', /text\/html/);
    expect(res.text).toContain(`href="forge://publicacion/${id}"`);
    await http().get('/p/"><script>').expect(400);
  });

  it('publica Swagger en /docs', async () => {
    await http().get('/docs').expect(200);
    const res = await http().get('/docs-json').expect(200);
    expect(res.body).toHaveProperty(['paths', '/health']);
  });
});
