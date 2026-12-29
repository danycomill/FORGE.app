import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import {
  notificationSettingsSchema,
  notificationText,
  withDefaultSettings,
  type AllNotificationSettings,
  type NotificationList,
  type NotificationSettings,
  type NotificationType,
  type PaginationQuery,
  type RegisterPushTokenRequest,
  type UnreadNotifications,
} from '@forge/shared';
import { randomUUID } from 'node:crypto';
import { parseCursor, toPage } from '../../common/page';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { userSummarySelect } from '../users/user.mapper';
import { PushSender } from './push-sender.service';

/** Canal de Android: la app lo crea con este mismo id. */
export const pushChannelId = 'avisos';

type Event = {
  userId: string;
  type: NotificationType;
  groupKey: string;
  actorId: string | null;
  postId: string | null;
  count: number;
};

@Injectable()
export class NotificationsService implements OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly pending = new Set<Promise<void>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly sender: PushSender,
  ) {}

  // ─── Lo que pasa en la app ──────────────────────────────────────────────────

  /** Seguir avisa una sola vez por persona: dejar de seguir y volver no molesta de nuevo. */
  followed(followerId: string, userId: string): void {
    this.background(async () => {
      await this.record(
        {
          userId,
          type: 'new_follower',
          groupKey: `follow:${followerId}`,
          actorId: followerId,
          postId: null,
          count: 1,
        },
        { once: true },
      );
    });
  }

  /** Alguien dio "me gusta" o comentó. */
  postActivity(type: 'likes' | 'comments', postId: string): void {
    this.background(() => this.syncPost(type, postId, true));
  }

  /** Alguien lo sacó: el grupo se achica o desaparece, sin avisar. */
  postActivityRemoved(type: 'likes' | 'comments', postId: string): void {
    this.background(() => this.syncPost(type, postId, false));
  }

  /** Racha en riesgo: una vez por día local. Devuelve si es la primera del día. */
  async streakAtRisk(userId: string, date: string): Promise<boolean> {
    return this.record(
      {
        userId,
        type: 'streak_at_risk',
        groupKey: `streak:${date}`,
        actorId: null,
        postId: null,
        count: 1,
      },
      { once: true },
    );
  }

  /** Espera los avisos en camino. */
  async idle(): Promise<void> {
    while (this.pending.size > 0) await Promise.all(this.pending);
  }

  async onModuleDestroy(): Promise<void> {
    await this.idle();
  }

  // ─── La campana ─────────────────────────────────────────────────────────────

  async list(userId: string, query: PaginationQuery): Promise<NotificationList> {
    const cursor = parseCursor(query.cursor);
    const rows = await this.prisma.notification.findMany({
      where: {
        userId,
        ...(cursor
          ? { OR: [{ at: { lt: cursor.at } }, { at: cursor.at, id: { lt: cursor.id } }] }
          : {}),
      },
      orderBy: [{ at: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      include: { actor: { select: userSummarySelect } },
    });
    return toPage(
      rows,
      query.limit,
      ({ id, type, actor, count, postId, readAt, at }) => ({
        id,
        type,
        actor,
        count,
        postId,
        read: readAt !== null,
        at: at.toISOString(),
      }),
      ({ at, id }) => ({ at, id }),
    );
  }

  async unread(userId: string): Promise<UnreadNotifications> {
    return { count: await this.prisma.notification.count({ where: { userId, readAt: null } }) };
  }

  async markRead(userId: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  // ─── Ajustes y teléfonos ────────────────────────────────────────────────────

  async settings(userId: string): Promise<AllNotificationSettings> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { notificationSettings: true },
    });
    return withDefaultSettings(parseSettings(user.notificationSettings));
  }

  /** Se mezcla en la base: dos cambios a la vez no se pisan. */
  async updateSettings(
    userId: string,
    changes: NotificationSettings,
  ): Promise<AllNotificationSettings> {
    await this.prisma.$executeRaw`
      UPDATE "User"
      SET "notificationSettings" = "notificationSettings" || ${JSON.stringify(changes)}::jsonb
      WHERE id = ${userId}::uuid
    `;
    return this.settings(userId);
  }

  /** El token es del teléfono: si entra otra cuenta, pasa a ser suyo. */
  async registerToken(
    userId: string,
    { token, platform }: RegisterPushTokenRequest,
  ): Promise<void> {
    await this.prisma.pushToken.upsert({
      where: { token },
      create: { userId, token, platform },
      update: { userId, platform },
    });
  }

  async removeToken(userId: string, token: string): Promise<void> {
    await this.prisma.pushToken.deleteMany({ where: { userId, token } });
  }

  // ─── Guardar y mandar ───────────────────────────────────────────────────────

  /** El pedido no espera el aviso, y si el aviso falla el "me gusta" quedó igual. */
  private background(work: () => Promise<void>): void {
    const job = work()
      .catch((error: unknown) => this.logger.error({ err: error }, 'No se pudo avisar'))
      .finally(() => this.pending.delete(job));
    this.pending.add(job);
  }

  /** Vuelve a contar el grupo desde los "me gusta" o los comentarios, sin los del autor. */
  private async syncPost(
    type: 'likes' | 'comments',
    postId: string,
    isNew: boolean,
  ): Promise<void> {
    const people =
      type === 'likes'
        ? Prisma.sql`SELECT "userId" AS id, "createdAt" FROM "Like" WHERE "postId" = ${postId}::uuid`
        : Prisma.sql`SELECT "authorId" AS id, "createdAt" FROM "Comment" WHERE "postId" = ${postId}::uuid`;
    const [group] = await this.prisma.$queryRaw<
      { authorId: string; count: number; last: string | null }[]
    >`
      SELECT p."authorId", COUNT(DISTINCT x.id)::int AS count,
        (ARRAY_AGG(x.id ORDER BY x."createdAt" DESC) FILTER (WHERE x.id IS NOT NULL))[1] AS last
      FROM "Post" p
      LEFT JOIN (${people}) x ON x.id <> p."authorId"
      WHERE p.id = ${postId}::uuid
      GROUP BY p."authorId"
    `;
    if (!group) return;
    const { authorId: userId, count, last: actorId } = group;
    const groupKey = `${type}:${postId}`;
    if (!actorId) {
      await this.prisma.notification.deleteMany({ where: { userId, groupKey } });
    } else if (isNew) {
      await this.record({ userId, type, groupKey, actorId, postId, count });
    } else {
      await this.prisma.notification.updateMany({
        where: { userId, groupKey },
        data: { count, actorId },
      });
    }
  }

  /**
   * Guarda el aviso y manda el push. Un grupo suena como mucho una vez por hora, y quién lo manda se
   * decide en la misma consulta: dos "me gusta" a la vez no mandan dos.
   */
  private async record(event: Event, { once = false } = {}): Promise<boolean> {
    const { userId, type, groupKey, actorId, postId, count } = event;
    const onConflict = once
      ? Prisma.sql`DO NOTHING`
      : Prisma.sql`DO UPDATE SET
          "actorId" = EXCLUDED."actorId", count = EXCLUDED.count, at = EXCLUDED.at, "readAt" = NULL,
          "pushedAt" = CASE
            WHEN n."pushedAt" > EXCLUDED."pushedAt" - INTERVAL '1 hour' THEN n."pushedAt"
            ELSE EXCLUDED."pushedAt"
          END`;
    const now = new Date();
    const [row] = await this.prisma.$queryRaw<{ pushedAt: Date }[]>`
      INSERT INTO "Notification" AS n
        (id, "userId", type, "groupKey", "actorId", "postId", count, at, "pushedAt")
      VALUES (${randomUUID()}::uuid, ${userId}::uuid, ${type}::"NotificationType", ${groupKey},
        ${actorId}::uuid, ${postId}::uuid, ${count}, ${now}, ${now})
      ON CONFLICT ("userId", "groupKey") ${onConflict}
      RETURNING "pushedAt"
    `;
    if (!row) return false;
    if (row.pushedAt.getTime() === now.getTime()) await this.push(event);
    return true;
  }

  /** A todos los teléfonos de la persona, salvo que haya apagado ese tipo. */
  private async push({ userId, type, actorId, postId, count }: Event): Promise<void> {
    const [user, actor] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { notificationSettings: true, pushTokens: { select: { token: true } } },
      }),
      actorId
        ? this.prisma.user.findUnique({ where: { id: actorId }, select: { displayName: true } })
        : null,
    ]);
    if (!user || user.pushTokens.length === 0) return;
    if (!withDefaultSettings(parseSettings(user.notificationSettings))[type]) return;

    const text = notificationText({ type, actorName: actor?.displayName ?? null, count });
    const dead = await this.sender.send(
      user.pushTokens.map(({ token }) => ({
        to: token,
        ...text,
        data: { type, postId, actorId },
        channelId: pushChannelId,
        sound: 'default' as const,
      })),
    );
    if (dead.length > 0) {
      await this.prisma.pushToken.deleteMany({ where: { token: { in: dead } } });
    }
  }
}

function parseSettings(saved: Prisma.JsonValue): NotificationSettings {
  return notificationSettingsSchema.safeParse(saved).data ?? {};
}
