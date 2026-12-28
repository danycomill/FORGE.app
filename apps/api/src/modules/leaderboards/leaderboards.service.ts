import { BadRequestException, Injectable } from '@nestjs/common';
import {
  errorCodes,
  idSchema,
  resolveLeaderboardPeriod,
  type Leaderboard,
  type LeaderboardQuery,
  type LeaderboardRow,
  type LeaderboardScope,
} from '@forge/shared';
import { z } from 'zod';
import { notFound } from '../../common/errors';
import { normalize, plain } from '../../common/text-search';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { StreakService } from '../stats/streak.service';
import { scoresSql } from './leaderboard.sql';

const PODIUM = 3;

/** La página sigue después de (valor, id): si entra gente nueva arriba, no se repiten filas. */
const cursorSchema = z.tuple([z.string().regex(/^\d{1,12}(\.\d{1,2})?$/), idSchema]);

function decodeCursor(cursor: string): z.infer<typeof cursorSchema> {
  try {
    return cursorSchema.parse(JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')));
  } catch {
    throw new BadRequestException({
      error: { code: errorCodes.badRequest, message: 'El cursor no es válido.' },
    });
  }
}

type Viewer = {
  id: string;
  gymId: string | null;
  city: string | null;
  country: string | null;
  gym: { name: string } | null;
};

type Row = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  gymName: string | null;
  value: Prisma.Decimal;
  rank: number;
  position: number;
  athletes: number;
  previousRank: number | null;
  /** Posición después de la cual empieza la página. */
  start: number;
};

@Injectable()
export class LeaderboardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly streaks: StreakService,
  ) {}

  /** Podio, filas desde el cuarto y tu posición (docs/05-reglas.md §5). */
  async leaderboard(
    viewerId: string,
    { metric, scope, period: requested, cursor, limit }: LeaderboardQuery,
    now: Date = new Date(),
  ): Promise<Leaderboard> {
    const after = cursor ? decodeCursor(cursor) : null;
    const period = resolveLeaderboardPeriod(metric, requested);
    const [viewer] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: viewerId },
        select: {
          id: true,
          gymId: true,
          city: true,
          country: true,
          gym: { select: { name: true } },
        },
      }),
      // Tu racha acá tiene que ser la misma que ves en Forja.
      metric === 'streak' ? this.streaks.evaluate(viewerId, now) : null,
    ]);
    if (!viewer) throw notFound('No encontramos ese usuario.');

    const base = { metric, scope, period, scopeName: scopeName(scope, viewer) };
    const members = await this.scopeMembers(scope, viewer);
    if (!members) {
      return { ...base, athletes: 0, podium: [], rows: [], nextCursor: null, me: null };
    }

    const start = after
      ? Prisma.sql`GREATEST(${PODIUM}, (
          SELECT COUNT(*) FROM scores
          WHERE value > ${after[0]}::numeric
            OR (value = ${after[0]}::numeric AND "userId" <= ${after[1]}::uuid)
        ))`
      : Prisma.sql`${PODIUM}::int`;
    const found = await this.prisma.$queryRaw<Row[]>`
      WITH ${scoresSql({ metric, period, members, asOf: now })}, ranked AS (
        SELECT "userId", value,
          RANK() OVER (ORDER BY value DESC) AS rank,
          ROW_NUMBER() OVER (ORDER BY value DESC, "userId") AS position,
          COUNT(*) OVER () AS athletes
        FROM scores
      ), previous AS (
        SELECT ls."userId", RANK() OVER (ORDER BY ls.value DESC) AS rank
        FROM "LeaderboardSnapshot" ls
        JOIN members m ON m.id = ls."userId"
        WHERE ls.metric = ${metric}::"LeaderboardMetric"
          AND ls.scope = 'world' AND ls."scopeKey" = ''
          AND ls.period = ${period}::"LeaderboardPeriod"
          AND ls."takenAt" = (SELECT MAX("takenAt") FROM "LeaderboardSnapshot")
      ), page AS (SELECT ${start} AS start)
      SELECT u.id, u.username, u."displayName", u."avatarUrl", g.name AS "gymName",
        r.value, r.rank::int, r.position::int, r.athletes::int, p.rank::int AS "previousRank",
        page.start::int
      FROM ranked r
      CROSS JOIN page
      JOIN "User" u ON u.id = r."userId"
      LEFT JOIN "Gym" g ON g.id = u."gymId"
      LEFT JOIN previous p ON p."userId" = r."userId"
      WHERE r.position <= ${PODIUM}
        OR r."userId" = ${viewerId}::uuid
        OR (r.position > page.start AND r.position <= page.start + ${limit})
      ORDER BY r.position
    `;

    const podium = found.filter(({ position }) => position <= PODIUM);
    const mine = found.find(({ id }) => id === viewerId);
    const page = found.filter(
      ({ position, start: from }) => position > from && position <= from + limit,
    );
    const last = page.at(-1);
    return {
      ...base,
      athletes: found[0]?.athletes ?? 0,
      podium: podium.map(toRow),
      rows: page.map(toRow),
      nextCursor:
        last && last.position < last.athletes
          ? Buffer.from(JSON.stringify([last.value.toFixed(), last.id])).toString('base64url')
          : null,
      me: mine ? toRow(mine) : null,
    };
  }

  /** Quiénes compiten en el alcance, o `null` si al perfil le falta el dato. */
  private async scopeMembers(scope: LeaderboardScope, viewer: Viewer): Promise<Prisma.Sql | null> {
    switch (scope) {
      case 'friends':
        return Prisma.sql`(u.id = ${viewer.id}::uuid OR EXISTS (
          SELECT 1 FROM "Follow" f
          WHERE f."followerId" = ${viewer.id}::uuid AND f."followingId" = u.id
        ))`;
      case 'gym':
        return viewer.gymId ? Prisma.sql`u."gymId" = ${viewer.gymId}::uuid` : null;
      case 'city': {
        if (!viewer.city) return null;
        const city = await this.samePlace(Prisma.sql`u.city`, viewer.city);
        const country = viewer.country
          ? await this.samePlace(Prisma.sql`u.country`, viewer.country)
          : Prisma.sql`u.country IS NULL`;
        return Prisma.sql`${city} AND ${country}`;
      }
      case 'country':
        return viewer.country ? this.samePlace(Prisma.sql`u.country`, viewer.country) : null;
      case 'world':
        return Prisma.sql`TRUE`;
    }
  }

  /**
   * "Córdoba" y "cordoba" son la misma ciudad. Primero se buscan sus escrituras: si el ranking
   * comparara sin acentos, Postgres calcularía mal cuánta gente es y tardaría cinco veces más.
   */
  private async samePlace(column: Prisma.Sql, value: string): Promise<Prisma.Sql> {
    const rows = await this.prisma.$queryRaw<{ place: string }[]>`
      SELECT DISTINCT ${column} AS place FROM "User" u
      WHERE ${plain(column)} = ${normalize(value)}
    `;
    return Prisma.sql`${column} IN (${Prisma.join([value, ...rows.map(({ place }) => place)])})`;
  }
}

function scopeName(scope: LeaderboardScope, viewer: Viewer): string | null {
  if (scope === 'gym') return viewer.gym?.name ?? null;
  if (scope === 'city') return viewer.city;
  if (scope === 'country') return viewer.country;
  return null;
}

function toRow(row: Row): LeaderboardRow {
  return {
    rank: row.rank,
    user: {
      id: row.id,
      username: row.username,
      displayName: row.displayName,
      avatarUrl: row.avatarUrl,
    },
    gymName: row.gymName,
    value: row.value.toNumber(),
    rankDelta: row.previousRank === null ? null : row.previousRank - row.rank,
  };
}
