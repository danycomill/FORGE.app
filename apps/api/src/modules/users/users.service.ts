import { BadRequestException, Injectable } from '@nestjs/common';
import {
  errorCodes,
  userErrorCodes,
  type FollowResponse,
  type PaginationQuery,
  type UserList,
  type UserProfile,
  type UserSearchQuery,
} from '@forge/shared';
import { z } from 'zod';
import { conflict, notFound } from '../../common/errors';
import { parseCursor, toPage } from '../../common/page';
import { normalize, plain } from '../../common/text-search';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { toUserListItem, userListItemSelect, userSummarySelect } from './user.mapper';

const userNotFound = () => notFound('No encontramos ese usuario.');

/** La búsqueda ordena por (rango, usuario) y el cursor guarda esa posición. */
const searchCursorSchema = z.tuple([z.number().int(), z.string()]);

function decodeSearchCursor(cursor: string): z.infer<typeof searchCursorSchema> {
  try {
    return searchCursorSchema.parse(JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')));
  } catch {
    throw new BadRequestException({
      error: { code: errorCodes.badRequest, message: 'El cursor no es válido.' },
    });
  }
}

/** Cuánta gente se sugiere: una sola página. */
const SUGGESTIONS = 20;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Los perfiles son públicos (docs/10 §2.6). */
  async profile(viewerId: string, userId: string): Promise<UserProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...userSummarySelect,
        bio: true,
        city: true,
        country: true,
        gym: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
            country: true,
            lat: true,
            lng: true,
          },
        },
        followers: { where: { followerId: viewerId }, select: { followerId: true } },
        _count: {
          select: {
            followers: true,
            following: true,
            workoutSessions: { where: { status: 'finished' } },
          },
        },
      },
    });
    if (!user) throw userNotFound();
    const { followers, _count, ...profile } = user;
    return {
      ...profile,
      followersCount: _count.followers,
      followingCount: _count.following,
      workoutsCount: _count.workoutSessions,
      isFollowing: followers.length > 0,
    };
  }

  async follow(viewerId: string, userId: string): Promise<FollowResponse> {
    if (viewerId === userId) {
      throw conflict(userErrorCodes.cannotFollowSelf, 'No puedes seguirte a ti.');
    }
    await this.assertExists(userId);
    const { count } = await this.prisma.follow.createMany({
      data: { followerId: viewerId, followingId: userId },
      skipDuplicates: true,
    });
    if (count > 0) this.notifications.followed(viewerId, userId);
    return this.followState(viewerId, userId);
  }

  async unfollow(viewerId: string, userId: string): Promise<FollowResponse> {
    await this.assertExists(userId);
    await this.prisma.follow.deleteMany({ where: { followerId: viewerId, followingId: userId } });
    return this.followState(viewerId, userId);
  }

  /** Quiénes lo siguen, del más reciente al más viejo. */
  async followers(viewerId: string, userId: string, query: PaginationQuery): Promise<UserList> {
    await this.assertExists(userId);
    const cursor = parseCursor(query.cursor);
    const rows = await this.prisma.follow.findMany({
      where: {
        followingId: userId,
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.at } },
                { createdAt: cursor.at, followerId: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { followerId: 'desc' }],
      take: query.limit + 1,
      select: { createdAt: true, follower: { select: userListItemSelect(viewerId) } },
    });
    return toPage(
      rows,
      query.limit,
      (row) => toUserListItem(row.follower),
      (row) => ({ at: row.createdAt, id: row.follower.id }),
    );
  }

  /** A quiénes sigue, del más reciente al más viejo. */
  async following(viewerId: string, userId: string, query: PaginationQuery): Promise<UserList> {
    await this.assertExists(userId);
    const cursor = parseCursor(query.cursor);
    const rows = await this.prisma.follow.findMany({
      where: {
        followerId: userId,
        ...(cursor
          ? {
              OR: [
                { createdAt: { lt: cursor.at } },
                { createdAt: cursor.at, followingId: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { followingId: 'desc' }],
      take: query.limit + 1,
      select: { createdAt: true, following: { select: userListItemSelect(viewerId) } },
    });
    return toPage(
      rows,
      query.limit,
      (row) => toUserListItem(row.following),
      (row) => ({ at: row.createdAt, id: row.following.id }),
    );
  }

  /**
   * Busca por usuario, nombre o gym, sin mayúsculas ni acentos. Primero el usuario exacto, después
   * los que empiezan igual y al final el resto, por orden alfabético.
   */
  async search(viewerId: string, query: UserSearchQuery): Promise<UserList> {
    const needle = normalize(query.q.replace(/^@/, '')).trim();
    if (!needle) return { items: [], nextCursor: null };
    const cursor = query.cursor ? decodeSearchCursor(query.cursor) : null;

    const found = await this.prisma.$queryRaw<{ id: string; username: string; rank: number }[]>`
      SELECT id, username, rank FROM (
        SELECT u.id, u.username,
          CASE
            WHEN u.username = ${needle} THEN 0
            WHEN STARTS_WITH(u.username, ${needle}) THEN 1
            ELSE 2
          END AS rank
        FROM "User" u
        LEFT JOIN "Gym" g ON g.id = u."gymId"
        WHERE u.id <> ${viewerId}::uuid
          AND (
            STRPOS(u.username, ${needle}) > 0
            OR STRPOS(${plain(Prisma.sql`u."displayName"`)}, ${needle}) > 0
            OR STRPOS(${plain(Prisma.sql`g.name`)}, ${needle}) > 0
          )
      ) matches
      ${cursor ? Prisma.sql`WHERE (rank, username) > (${cursor[0]}::int, ${cursor[1]})` : Prisma.empty}
      ORDER BY rank, username
      LIMIT ${query.limit + 1}
    `;

    const page = found.slice(0, query.limit);
    const last = page.at(-1);
    return {
      items: await this.listItems(viewerId, page),
      nextCursor:
        found.length > query.limit && last
          ? Buffer.from(JSON.stringify([last.rank, last.username])).toString('base64url')
          : null,
    };
  }

  /**
   * Gente de mi gym que todavía no sigo. Primero quienes entrenaron hace menos: al seguirlos, el feed
   * se llena. Sin gym no hay a quién sugerir.
   */
  async suggestions(viewerId: string): Promise<UserList> {
    const found = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT u.id FROM "User" u
      WHERE u."gymId" = (SELECT "gymId" FROM "User" WHERE id = ${viewerId}::uuid)
        AND u.id <> ${viewerId}::uuid
        AND NOT EXISTS (
          SELECT 1 FROM "Follow" f
          WHERE f."followerId" = ${viewerId}::uuid AND f."followingId" = u.id
        )
      ORDER BY (
        SELECT MAX(w."startedAt") FROM "WorkoutSession" w
        WHERE w."userId" = u.id AND w.status = 'finished'
      ) DESC NULLS LAST, u.username
      LIMIT ${SUGGESTIONS}
    `;
    return { items: await this.listItems(viewerId, found), nextCursor: null };
  }

  /** Los usuarios de una consulta que solo trajo ids, en el mismo orden. */
  private async listItems(
    viewerId: string,
    found: readonly { id: string }[],
  ): Promise<UserList['items']> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: found.map(({ id }) => id) } },
      select: userListItemSelect(viewerId),
    });
    const byId = new Map(users.map((user) => [user.id, toUserListItem(user)]));
    return found.flatMap(({ id }) => byId.get(id) ?? []);
  }

  private async followState(viewerId: string, userId: string): Promise<FollowResponse> {
    const [followersCount, mine] = await Promise.all([
      this.prisma.follow.count({ where: { followingId: userId } }),
      this.prisma.follow.count({ where: { followerId: viewerId, followingId: userId } }),
    ]);
    return { isFollowing: mine > 0, followersCount };
  }

  private async assertExists(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw userNotFound();
  }
}
