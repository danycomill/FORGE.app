import { randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  apiErrorSchema,
  authResponseSchema,
  commentListSchema,
  commentSchema,
  feedSchema,
  MAX_UPLOAD_BYTES,
  meSchema,
  postSchema,
  presignUploadResponseSchema,
  type UploadKind,
} from '@forge/shared';
import request from 'supertest';
import { startFakeStorage } from './fake-storage';

// Usan el Postgres real con las migraciones aplicadas, y un storage de mentira.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL ??= 'postgresql://forge:forge@localhost:5432/forge';
process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-'.padEnd(40, 'x');

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

type Session = { token: string; userId: string };

const storageKey = 'clave-de-prueba';

async function startApp() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
  setupApp(app);
  await app.init();
  return app;
}

describe('Fotos', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let storage: Awaited<ReturnType<typeof startFakeStorage>>;
  let ip = '';
  let testNumber = 0;

  const truncate = () =>
    prisma.$executeRawUnsafe(
      'TRUNCATE "AuthAttempt", "RefreshToken", "User" RESTART IDENTITY CASCADE',
    );

  beforeAll(async () => {
    storage = await startFakeStorage(storageKey);
    process.env.SUPABASE_URL = storage.url;
    process.env.SUPABASE_SECRET_KEY = storageKey;
    app = await startApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    testNumber += 1;
    ip = `10.18.${testNumber}.1`;
    await truncate();
  });

  afterAll(async () => {
    await truncate();
    await app.close();
    await storage.stop();
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;
  });

  function as({ token }: Session, server = app) {
    const http = request(server.getHttpServer());
    const auth = (req: request.Test) =>
      req.set('Authorization', `Bearer ${token}`).set('X-Forwarded-For', ip);
    return {
      get: (url: string) => auth(http.get(url)),
      post: (url: string, body: object = {}) => auth(http.post(url)).send(body),
      patch: (url: string, body: object) => auth(http.patch(url)).send(body),
      delete: (url: string) => auth(http.delete(url)),
    };
  }

  async function signUp(username: string): Promise<Session> {
    const res = await request(app.getHttpServer())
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
  const statusOf = async (url: string) => (await fetch(url)).status;

  /** Pide permiso y sube, como la app. */
  async function upload(who: Session, kind: UploadKind): Promise<string> {
    const res = await as(who)
      .post('/uploads/presign', { kind, contentType: 'image/jpeg', sizeBytes: 3 })
      .expect(200);
    const { uploadUrl, headers, publicUrl } = presignUploadResponseSchema.parse(res.body);
    const put = await fetch(uploadUrl, { method: 'PUT', headers, body: new Uint8Array([1, 2, 3]) });
    expect(put.status).toBe(200);
    return publicUrl;
  }

  it('sube la foto directo al storage y queda visible', async () => {
    const ana = await signUp('ana');
    const url = await upload(ana, 'avatar');
    expect(url).toContain(`/fotos/avatar/${ana.userId}/`);
    expect(await statusOf(url)).toBe(200);
  });

  it('rechaza archivos de más de 5 MB o de otro tipo', async () => {
    const ana = await signUp('ana');
    const presign = (body: object) =>
      as(ana).post('/uploads/presign', {
        kind: 'avatar',
        contentType: 'image/jpeg',
        sizeBytes: 3,
        ...body,
      });
    await presign({ sizeBytes: MAX_UPLOAD_BYTES }).expect(200);
    await presign({ sizeBytes: MAX_UPLOAD_BYTES + 1 }).expect(400);
    await presign({ contentType: 'image/gif' }).expect(400);
    await presign({ contentType: 'application/pdf' }).expect(400);
  });

  it('cambia la foto de perfil, se ve en el feed y borra la anterior', async () => {
    const ana = await signUp('ana');
    const first = await upload(ana, 'avatar');
    await as(ana).patch('/me', { avatarUrl: first }).expect(200);
    const second = await upload(ana, 'avatar');
    const res = await as(ana).patch('/me', { avatarUrl: second }).expect(200);
    expect(meSchema.parse(res.body).avatarUrl).toBe(second);
    expect(await statusOf(first)).toBe(404);

    // Guardar otro dato, o la misma foto, no la toca.
    await as(ana).patch('/me', { bio: 'Pesas', avatarUrl: second }).expect(200);
    expect(await statusOf(second)).toBe(200);

    const imageUrl = await upload(ana, 'post_image');
    await as(ana).post('/posts', { imageUrl }).expect(201);
    const feed = feedSchema.parse((await as(ana).get('/feed').expect(200)).body);
    expect(feed.items[0]?.author.avatarUrl).toBe(second);

    await as(ana).patch('/me', { avatarUrl: null }).expect(200);
    expect(await statusOf(second)).toBe(404);
  });

  it('publica una foto con o sin texto y la ven sus seguidores', async () => {
    const ana = await signUp('ana');
    const beto = await signUp('beto');
    await as(beto).post(`/users/${ana.userId}/follow`).expect(200);
    const imageUrl = await upload(ana, 'post_image');
    const res = await as(ana).post('/posts', { imageUrl, text: ' 5 km hoy ' }).expect(201);
    expect(postSchema.parse(res.body)).toMatchObject({
      type: 'photo',
      imageUrl,
      text: '5 km hoy',
      workout: null,
    });
    const silent = await as(ana)
      .post('/posts', { imageUrl: await upload(ana, 'post_image') })
      .expect(201);
    expect(postSchema.parse(silent.body).text).toBeNull();
    await as(ana).post('/posts', { text: 'Sin foto' }).expect(400);

    const feed = feedSchema.parse((await as(beto).get('/feed').expect(200)).body);
    expect(feed.items.map(({ type }) => type)).toEqual(['photo', 'photo']);
  });

  it('le suma una foto a su entreno, la cambia y la quita', async () => {
    const ana = await signUp('ana');
    const beto = await signUp('beto');
    const { id } = await prisma.post.create({ data: { authorId: ana.userId, type: 'workout' } });
    const edit = async (body: object) =>
      postSchema.parse((await as(ana).patch(`/posts/${id}`, body).expect(200)).body);

    const first = await upload(ana, 'post_image');
    expect(await edit({ imageUrl: first, text: 'Con todo' })).toMatchObject({
      imageUrl: first,
      text: 'Con todo',
    });
    const second = await upload(ana, 'post_image');
    expect(await edit({ imageUrl: second })).toMatchObject({ imageUrl: second, text: 'Con todo' });
    expect(await statusOf(first)).toBe(404);
    expect(await edit({ imageUrl: null, text: '' })).toMatchObject({ imageUrl: null, text: null });
    expect(await statusOf(second)).toBe(404);

    await as(beto).patch(`/posts/${id}`, { text: 'mío' }).expect(403);
    const theirs = await upload(beto, 'post_image');
    await as(ana).patch(`/posts/${id}`, { imageUrl: theirs }).expect(400);
    await as(ana).patch(`/posts/${randomUUID()}`, { text: 'x' }).expect(404);

    // Una foto suelta puede cambiar su texto, pero no quedarse sin foto.
    const photo = postSchema.parse(
      (await as(ana).post('/posts', { imageUrl: await upload(ana, 'post_image') })).body,
    );
    await as(ana).patch(`/posts/${photo.id}`, { imageUrl: null }).expect(400);
  });

  it('comenta con texto, con foto o con las dos cosas', async () => {
    const ana = await signUp('ana');
    const post = await as(ana).post('/posts', { imageUrl: await upload(ana, 'post_image') });
    const url = `/posts/${postSchema.parse(post.body).id}/comments`;

    const imageUrl = await upload(ana, 'comment_image');
    const onlyPhoto = commentSchema.parse((await as(ana).post(url, { imageUrl })).body);
    expect(onlyPhoto).toMatchObject({ text: '', imageUrl });
    await as(ana).post(url, { text: 'Solo texto' }).expect(201);
    await as(ana)
      .post(url, { text: 'Las dos', imageUrl: await upload(ana, 'comment_image') })
      .expect(201);
    await as(ana).post(url, { text: '  ' }).expect(400);

    const list = commentListSchema.parse((await as(ana).get(url).expect(200)).body);
    expect(list.items.map(({ text, imageUrl: image }) => [text, image !== null])).toEqual([
      ['', true],
      ['Solo texto', false],
      ['Las dos', true],
    ]);

    await as(ana).delete(`/comments/${onlyPhoto.id}`).expect(204);
    expect(await statusOf(imageUrl)).toBe(404);
  });

  it('borrar la publicación borra su foto y las de los comentarios; solo puede quien la hizo', async () => {
    const ana = await signUp('ana');
    const beto = await signUp('beto');
    const photo = await upload(ana, 'post_image');
    const { id } = postSchema.parse((await as(ana).post('/posts', { imageUrl: photo })).body);
    const reply = await upload(beto, 'comment_image');
    await as(beto).post(`/posts/${id}/comments`, { imageUrl: reply }).expect(201);

    expect(errorCode((await as(beto).delete(`/posts/${id}`).expect(403)).body)).toBe('FORBIDDEN');
    expect(await statusOf(photo)).toBe(200);
    await as(ana).delete(`/posts/${id}`).expect(204);
    expect([await statusOf(photo), await statusOf(reply)]).toEqual([404, 404]);
    await as(ana).get(`/posts/${id}`).expect(404);
    await as(ana).delete(`/posts/${id}`).expect(404);
  });

  it('no borra publicaciones que no son fotos', async () => {
    const ana = await signUp('ana');
    const post = await prisma.post.create({ data: { authorId: ana.userId, type: 'routine' } });
    await as(ana).delete(`/posts/${post.id}`).expect(403);
  });

  it('no acepta fotos de otra persona, de otro tipo ni links de afuera', async () => {
    const ana = await signUp('ana');
    const beto = await signUp('beto');
    const fromBeto = await upload(beto, 'avatar');
    const mine = await upload(ana, 'post_image');
    const folder = mine.slice(0, mine.lastIndexOf('/'));
    for (const avatarUrl of [
      fromBeto,
      mine,
      'https://example.com/foto.jpg',
      `${folder.replace('post_image', 'avatar')}/../../${beto.userId}/x.jpg`,
    ]) {
      const res = await as(ana).patch('/me', { avatarUrl }).expect(400);
      expect(errorCode(res.body)).toBe('IMAGE_NOT_ALLOWED');
    }
    await as(ana).post('/posts', { imageUrl: fromBeto }).expect(400);
  });

  it('sin storage configurado avisa y el resto de la API sigue', async () => {
    const ana = await signUp('ana');
    delete process.env.SUPABASE_URL;
    const bare = await startApp();
    try {
      const res = await as(ana, bare)
        .post('/uploads/presign', { kind: 'avatar', contentType: 'image/png', sizeBytes: 3 })
        .expect(503);
      expect(errorCode(res.body)).toBe('UPLOADS_UNAVAILABLE');
      await as(ana, bare).patch('/me', { bio: 'Pesas', avatarUrl: null }).expect(200);
    } finally {
      await bare.close();
      process.env.SUPABASE_URL = storage.url;
    }
  });
});
