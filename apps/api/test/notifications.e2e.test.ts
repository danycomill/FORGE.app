import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  allNotificationSettingsSchema,
  authResponseSchema,
  commentSchema,
  notificationListSchema,
  unreadNotificationsSchema,
} from '@forge/shared';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL ??= 'postgresql://forge:forge@localhost:5432/forge';
process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba-'.padEnd(40, 'x');
process.env.CRON_SECRET = 'cron-de-prueba-'.padEnd(40, 'x');

import { AppModule } from '../src/app.module';
import { toDbDate } from '../src/common/db-date';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { PushSender, type PushMessage } from '../src/modules/notifications/push-sender.service';
import { StreakReminderService } from '../src/modules/notifications/streak-reminder.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { setupApp } from '../src/setup-app';

type Session = { token: string; userId: string };

/** Guarda lo que habría mandado a Expo. */
class FakeSender {
  sent: PushMessage[] = [];
  dead: string[] = [];
  fail = false;

  send(messages: PushMessage[]): Promise<string[]> {
    if (this.fail) return Promise.reject(new Error('Expo no responde'));
    this.sent.push(...messages);
    return Promise.resolve(messages.map(({ to }) => to).filter((to) => this.dead.includes(to)));
  }
}

const phone = (name: string) => `ExponentPushToken[${name}]`;

describe('Avisos', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let notifications: NotificationsService;
  let sender: FakeSender;
  let ip = '';
  let testNumber = 0;

  const truncate = () =>
    prisma.$executeRawUnsafe(
      'TRUNCATE "AuthAttempt", "RefreshToken", "User" RESTART IDENTITY CASCADE',
    );

  beforeAll(async () => {
    sender = new FakeSender();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PushSender)
      .useValue(sender)
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    notifications = app.get(NotificationsService);
  });

  beforeEach(async () => {
    testNumber += 1;
    ip = `10.25.${testNumber}.1`;
    Object.assign(sender, { sent: [], dead: [], fail: false });
    await truncate();
  });

  afterAll(async () => {
    await truncate();
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  function as({ token }: Session) {
    const auth = (req: request.Test) =>
      req.set('Authorization', `Bearer ${token}`).set('X-Forwarded-For', ip);
    return {
      get: (url: string) => auth(http().get(url)),
      post: (url: string, body: object = {}) => auth(http().post(url)).send(body),
      put: (url: string, body: object) => auth(http().put(url)).send(body),
      delete: (url: string, body: object = {}) => auth(http().delete(url)).send(body),
    };
  }

  /** Una cuenta con su teléfono registrado. */
  async function signUp(username: string): Promise<Session> {
    const res = await http()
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
    const session = { token: tokens.accessToken, userId: user.id };
    await register(session, phone(username));
    return session;
  }

  const register = (who: Session, token: string) =>
    as(who).post('/me/push-tokens', { token, platform: 'android' }).expect(204);

  const addPost = async (author: Session): Promise<string> =>
    (await prisma.post.create({ data: { authorId: author.userId, type: 'routine', text: 'Hola' } }))
      .id;

  async function bell(who: Session) {
    await notifications.idle();
    return notificationListSchema.parse((await as(who).get('/me/notifications').expect(200)).body)
      .items;
  }

  const unread = async (who: Session) =>
    unreadNotificationsSchema.parse(
      (await as(who).get('/me/notifications/unread').expect(200)).body,
    ).count;

  it('seguir avisa una sola vez, aunque deje de seguir y vuelva', async () => {
    const [ana, beto] = [await signUp('ana'), await signUp('beto')];
    await as(ana).post(`/users/${beto.userId}/follow`).expect(200);
    await as(ana).post(`/users/${beto.userId}/follow`).expect(200);
    await as(ana).delete(`/users/${beto.userId}/follow`).expect(200);
    await as(ana).post(`/users/${beto.userId}/follow`).expect(200);

    expect(await bell(beto)).toMatchObject([
      { type: 'new_follower', actor: { username: 'ana' }, count: 1, postId: null, read: false },
    ]);
    expect(sender.sent).toEqual([
      {
        to: phone('beto'),
        title: 'Nuevo seguidor',
        body: 'ana empezó a seguirte.',
        data: { type: 'new_follower', postId: null, actorId: ana.userId },
        channelId: 'avisos',
        sound: 'default',
      },
    ]);
    expect(await bell(ana)).toEqual([]);
  });

  it('agrupa las chispas de una publicación y suena una vez por hora', async () => {
    const [ana, beto, caro] = [await signUp('ana'), await signUp('beto'), await signUp('caro')];
    const postId = await addPost(ana);
    await as(ana).post(`/posts/${postId}/like`).expect(200);
    expect(await bell(ana)).toEqual([]);

    await as(beto).post(`/posts/${postId}/like`).expect(200);
    await notifications.idle();
    await as(caro).post(`/posts/${postId}/like`).expect(200);
    expect(await bell(ana)).toMatchObject([
      { type: 'likes', actor: { username: 'caro' }, count: 2, postId },
    ]);
    expect(sender.sent.map(({ body }) => body)).toEqual(['beto le dio chispas a tu publicación.']);

    // Una hora después, la próxima vuelve a sonar.
    await prisma.notification.updateMany({ data: { pushedAt: new Date(Date.now() - 3_700_000) } });
    const dani = await signUp('dani');
    await as(dani).post(`/posts/${postId}/like`).expect(200);
    await notifications.idle();
    expect(sender.sent.at(-1)?.body).toBe(
      'dani y 2 personas más le dieron chispas a tu publicación.',
    );

    // Sacarlas achica el grupo y, sin ninguna, lo borra.
    await as(dani).delete(`/posts/${postId}/like`).expect(200);
    expect(await bell(ana)).toMatchObject([{ actor: { username: 'caro' }, count: 2 }]);
    await as(caro).delete(`/posts/${postId}/like`).expect(200);
    await as(beto).delete(`/posts/${postId}/like`).expect(200);
    expect(await bell(ana)).toEqual([]);
    expect(sender.sent).toHaveLength(2);
  });

  it('comentar avisa al autor y borrar el comentario saca el aviso', async () => {
    const [ana, beto] = [await signUp('ana'), await signUp('beto')];
    const postId = await addPost(ana);
    const res = await as(beto).post(`/posts/${postId}/comments`, { text: 'Crack' }).expect(201);
    await as(beto).post(`/posts/${postId}/comments`, { text: 'Otra' }).expect(201);
    // Dos comentarios de la misma persona son una persona.
    expect(await bell(ana)).toMatchObject([{ type: 'comments', count: 1, postId }]);
    expect(sender.sent).toMatchObject([
      {
        to: phone('ana'),
        body: 'beto comentó tu publicación.',
        data: { type: 'comments', postId },
      },
    ]);

    await prisma.comment.deleteMany({ where: { id: { not: commentSchema.parse(res.body).id } } });
    await as(beto)
      .delete(`/comments/${commentSchema.parse(res.body).id}`)
      .expect(204);
    expect(await bell(ana)).toEqual([]);
  });

  it('apagar un tipo corta el push pero queda en la campana', async () => {
    const [ana, beto] = [await signUp('ana'), await signUp('beto')];
    const settings = async (body: object) =>
      allNotificationSettingsSchema.parse(
        (await as(ana).put('/me/notification-settings', body).expect(200)).body,
      );
    expect(await settings({ likes: false })).toMatchObject({ likes: false, comments: true });
    expect(await settings({ comments: false })).toMatchObject({ likes: false, comments: false });
    expect(await settings({ comments: true })).toMatchObject({ likes: false, comments: true });
    await as(ana).put('/me/notification-settings', { otra: true }).expect(400);

    const postId = await addPost(ana);
    await as(beto).post(`/posts/${postId}/like`).expect(200);
    await as(beto).post(`/posts/${postId}/comments`, { text: 'Crack' }).expect(201);
    expect(await bell(ana)).toHaveLength(2);
    expect(sender.sent.map(({ data }) => data.type)).toEqual(['comments']);
  });

  it('marca como leído, y algo nuevo en el grupo lo vuelve a prender', async () => {
    const [ana, beto, caro] = [await signUp('ana'), await signUp('beto'), await signUp('caro')];
    const postId = await addPost(ana);
    await as(beto).post(`/posts/${postId}/like`).expect(200);
    await as(beto).post(`/users/${ana.userId}/follow`).expect(200);
    await notifications.idle();
    expect(await unread(ana)).toBe(2);
    await as(ana).post('/me/notifications/read').expect(204);
    expect(await unread(ana)).toBe(0);

    await as(caro).post(`/posts/${postId}/like`).expect(200);
    expect(await bell(ana)).toMatchObject([
      { type: 'likes', read: false },
      { type: 'new_follower', read: true },
    ]);
    const page = notificationListSchema.parse(
      (await as(ana).get('/me/notifications?limit=1').expect(200)).body,
    );
    const next = await as(ana).get(`/me/notifications?limit=1&cursor=${page.nextCursor}`);
    expect(notificationListSchema.parse(next.body)).toMatchObject({
      items: [{ type: 'new_follower' }],
      nextCursor: null,
    });
  });

  it('el teléfono es de la última cuenta que entró, y se olvida al salir o desinstalar', async () => {
    const [ana, beto] = [await signUp('ana'), await signUp('beto')];
    await register(beto, phone('ana'));
    // Ana ya no es la dueña: no puede sacarlo.
    await as(ana)
      .delete('/me/push-tokens', { token: phone('ana') })
      .expect(204);
    const tokens = async () =>
      (await prisma.pushToken.findMany({ where: { userId: beto.userId } }))
        .map(({ token }) => token)
        .sort();
    expect(await tokens()).toEqual([phone('ana'), phone('beto')]);

    sender.dead = [phone('ana')];
    await as(ana).post(`/users/${beto.userId}/follow`).expect(200);
    await notifications.idle();
    expect(await tokens()).toEqual([phone('beto')]);
    await as(beto)
      .delete('/me/push-tokens', { token: phone('beto') })
      .expect(204);
    expect(await tokens()).toEqual([]);
  });

  it('si Expo no responde, el pedido sale bien y el aviso queda en la campana', async () => {
    const [ana, beto] = [await signUp('ana'), await signUp('beto')];
    sender.fail = true;
    await as(ana).post(`/users/${beto.userId}/follow`).expect(200);
    expect(await bell(beto)).toHaveLength(1);
  });

  it('pide sesión', async () => {
    await http().get('/me/notifications').expect(401);
    await http().post('/internal/jobs/streak-reminders').expect(401);
    await http()
      .post('/internal/jobs/streak-reminders')
      .set('Authorization', `Bearer ${process.env.CRON_SECRET}`)
      .expect(200);
  });

  describe('racha en riesgo', () => {
    // Domingo 20/12: meta de 3 y dos días entrenados en la semana. Sin entrenar hoy, no llega.
    const sundayAt = (hour: number) =>
      new Date(`2026-12-20T${String(hour).padStart(2, '0')}:30:00-03:00`);
    const week = ['2026-12-14', '2026-12-16'];
    let job: StreakReminderService;

    beforeAll(() => {
      job = app.get(StreakReminderService);
    });

    async function runner(username: string, days: string[], weeklyGoal = 3): Promise<Session> {
      const session = await signUp(username);
      await prisma.user.update({
        where: { id: session.userId },
        data: { weeklyGoal, timezone: 'America/Argentina/Buenos_Aires' },
      });
      await prisma.userStats.upsert({
        where: { userId: session.userId },
        create: { userId: session.userId, streakStartedOn: toDbDate('2026-12-14') },
        update: { streakStartedOn: toDbDate('2026-12-14') },
      });
      await prisma.dailyActivity.createMany({
        data: days.map((date) => ({
          userId: session.userId,
          date: toDbDate(date),
          sessions: 1,
          volumeKg: 1000,
          state: 'trained' as const,
        })),
      });
      return session;
    }

    it('avisa de noche, una vez por día y solo a quien le hace falta entrenar', async () => {
      const ana = await runner('ana', week);
      await runner('cumplio', [...week, '2026-12-18']);
      await runner('hoy', [...week, '2026-12-20']);

      expect(await job.run(sundayAt(15))).toEqual({ reminded: 0, failed: 0 });
      expect(await job.run(sundayAt(23))).toEqual({ reminded: 0, failed: 0 });
      expect(await job.run(sundayAt(19))).toEqual({ reminded: 1, failed: 0 });
      expect(await job.run(sundayAt(20))).toEqual({ reminded: 0, failed: 0 });
      expect(sender.sent).toMatchObject([
        { to: phone('ana'), title: 'Tu racha está en riesgo', data: { type: 'streak_at_risk' } },
      ]);
      expect(await bell(ana)).toMatchObject([{ type: 'streak_at_risk', actor: null }]);
    });

    it('a mitad de semana, con días de sobra, no molesta', async () => {
      await runner('ana', ['2026-12-14']);
      expect(await job.run(new Date('2026-12-16T19:30:00-03:00'))).toEqual({
        reminded: 0,
        failed: 0,
      });
    });
  });
});
