import { Injectable } from '@nestjs/common';
import {
  areaM2,
  equatorZoneM2,
  gymWarMinRunners,
  localDate,
  loopHeat,
  addDays,
  maxRunSpeedKmh,
  maxZoneHeat,
  minZoneHeat,
  runDayMinDurationSec,
  runLeague,
  territories,
  weekStart,
  zoneCenter,
  zoneHeat,
  type CreateRunRequest,
  type CreateRunResponse,
  type GymWar,
  type MyTerritory,
  type PaginationQuery,
  type Run,
  type RunLeagueBoard,
  type RunList,
  type ZoneResult,
  type TerritoryMap,
  type TerritoryMapQuery,
  type TerritoryWorld,
  type TerritoryWorldQuery,
} from '@forge/shared';
import { fromDbDate, toDbDate } from '../../common/db-date';
import { conflict, notFound } from '../../common/errors';
import { parseCursor, toPage } from '../../common/page';
import { Prisma, type Run as RunRow } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { userSummarySelect } from '../users/user.mapper';
import { heatNow } from './territory.sql';

const dayMs = 24 * 60 * 60 * 1000;
/** Una carrera hecha sin señal se puede subir después, pero no semanas más tarde. */
const maxAgeMs = 7 * dayMs;
/** El reloj del teléfono puede ir un poco adelantado. */
const clockSkewMs = 5 * 60 * 1000;
/** Unos 60 km². Con más, faltarían las celdas más frías: ahí toca pedir partes más chicas. */
const maxZonesOnMap = 80_000;
/** Unos 3 km más que lo visible: el borde de la pantalla no corta un territorio a la mitad. */
const mapMargin = 0.03;
const boardSize = 50;
/** Territorios a menos de esto, en grados, son el mismo lugar: unos 10 km. */
const placeStep = 0.1;
const worldLeaders = 20;

@Injectable()
export class TerritoryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Guarda la carrera, suma los grados de lo que encerró y el día de la racha. */
  async create(
    userId: string,
    input: CreateRunRequest,
    now: Date = new Date(),
  ): Promise<CreateRunResponse> {
    const user = await this.user(userId);
    const startedAt = new Date(input.startedAt);
    const date = localDate(startedAt, user.timezone);
    const counts = isPlausible(input, now);

    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.run.createMany({
        data: {
          id: input.id,
          userId,
          startedAt,
          date: toDbDate(date),
          durationSec: input.durationSec,
          distanceM: input.distanceM,
          counts,
        },
        skipDuplicates: true,
      });
      if (count === 0) {
        const saved = await tx.run.findUniqueOrThrow({ where: { id: input.id } });
        if (saved.userId !== userId) throw conflict('RUN_EXISTS', 'Esa carrera ya está guardada.');
        return { run: toRun(saved), zones: [] };
      }

      const zones = counts ? await this.conquer(tx, userId, input, date, now) : [];
      const total = (result: ZoneResult) =>
        Math.round(areaM2(zones.filter((item) => item.result === result).map(({ zone }) => zone)));
      const run = await tx.run.update({
        where: { id: input.id },
        data: {
          capturedM2: total('captured'),
          stolenM2: total('stolen'),
          reinforcedM2: total('reinforced'),
        },
      });

      // Correr cuenta para la racha (docs/05-reglas.md §1). No suma en "entrenos" ni en kilos.
      if (counts && input.durationSec >= runDayMinDurationSec) {
        await tx.dailyActivity.upsert({
          where: { userId_date: { userId, date: toDbDate(date) } },
          create: { userId, date: toDbDate(date), state: 'trained' },
          update: { state: 'trained' },
        });
      }
      return { run: toRun(run), zones };
    });
  }

  async runs(userId: string, query: PaginationQuery): Promise<RunList> {
    const cursor = parseCursor(query.cursor);
    const rows = await this.prisma.run.findMany({
      where: {
        userId,
        ...(cursor
          ? {
              OR: [
                { startedAt: { lt: cursor.at } },
                { startedAt: cursor.at, id: { lt: cursor.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    });
    return toPage(rows, query.limit, toRun, ({ startedAt, id }) => ({ at: startedAt, id }));
  }

  /** Los territorios de una parte del mapa, con sus dueños. */
  async map(box: TerritoryMapQuery, now: Date = new Date()): Promise<TerritoryMap> {
    const rows = await this.prisma.$queryRaw<{ zone: string; ownerId: string; heat: number }[]>`
      SELECT zone, "userId" AS "ownerId", heat
      FROM (
        SELECT DISTINCT ON (z.zone) z.zone, z."userId", ${heatNow(now)} AS heat
        FROM "ZoneHeat" z
        WHERE z.lat BETWEEN ${box.minLat - mapMargin} AND ${box.maxLat + mapMargin}
          AND z.lng BETWEEN ${box.minLng - mapMargin} AND ${box.maxLng + mapMargin}
        ORDER BY z.zone, heat DESC, z."userId"
      ) owned
      WHERE heat >= ${minZoneHeat}
      ORDER BY heat DESC
      LIMIT ${maxZonesOnMap}
    `;
    const byOwner = new Map<string, Map<string, number>>();
    for (const { zone, ownerId, heat } of rows) {
      const zones = byOwner.get(ownerId) ?? new Map<string, number>();
      byOwner.set(ownerId, zones.set(zone, heat));
    }
    return {
      territories: [...byOwner]
        .flatMap(([ownerId, heats]) =>
          territories(heats.keys()).map(({ zones, rings, center }) => ({
            ownerId,
            areaM2: Math.round(areaM2(zones)),
            heat: Math.round(
              zones.reduce((total, zone) => total + (heats.get(zone) ?? 0), 0) / zones.length,
            ),
            rings,
            center,
          })),
        )
        .sort((a, b) => b.areaM2 - a.areaM2),
      owners: await this.owners([...byOwner.keys()]),
    };
  }

  /**
   * Lo mismo, de lejos: un punto por cuadro de `step` grados, con cuánto hay y quién tiene más.
   * shortcut: recorre todas las celdas de esa parte del mapa; con millones, guardar un resumen por
   * lugar y actualizarlo cada tanto.
   */
  async world(box: TerritoryWorldQuery, now: Date = new Date()): Promise<TerritoryWorld> {
    const [found] = await this.prisma.$queryRaw<
      Pick<TerritoryWorld, 'areaM2' | 'people' | 'spots' | 'leaders'>[]
    >`
      WITH owned AS (${ownedZones(
        Prisma.sql`z.lat BETWEEN ${box.minLat} AND ${box.maxLat}
          AND z.lng BETWEEN ${box.minLng} AND ${box.maxLng}`,
        now,
      )}), pieces AS (
        SELECT "userId", FLOOR(lat / ${placeStep}::float8) AS y, FLOOR(lng / ${placeStep}::float8) AS x,
          ${preciseArea} AS area, AVG(lat) AS lat, AVG(lng) AS lng
        FROM owned GROUP BY 1, 2, 3
      ), places AS (
        SELECT y, x, SUM(area) AS area,
          SUM(lat * area) / SUM(area) AS lat, SUM(lng * area) / SUM(area) AS lng
        FROM pieces GROUP BY y, x
      ), cells AS (
        SELECT *, FLOOR(lat / ${box.step}::float8) AS cy, FLOOR(lng / ${box.step}::float8) AS cx FROM places
      ), shares AS (
        SELECT c.cy, c.cx, p."userId", SUM(p.area) AS area
        FROM pieces p JOIN cells c USING (y, x) GROUP BY 1, 2, 3
      ), heads AS (
        SELECT cy, cx, COUNT(*)::int AS people,
          (ARRAY_AGG("userId" ORDER BY area DESC, "userId"))[1] AS leader
        FROM shares GROUP BY cy, cx
      ), spots AS (
        SELECT cy, cx, COUNT(*)::int AS places, SUM(area) AS area,
          (ARRAY_AGG(lat ORDER BY area DESC))[1] AS lat, (ARRAY_AGG(lng ORDER BY area DESC))[1] AS lng
        FROM cells GROUP BY cy, cx
      ), people AS (
        SELECT "userId", SUM(area) AS area FROM pieces GROUP BY "userId"
      )
      SELECT
        (SELECT COALESCE(ROUND(SUM(area)), 0)::float8 FROM people) AS "areaM2",
        (SELECT COUNT(*)::int FROM people) AS people,
        (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT(
          'center', JSON_BUILD_OBJECT('lat', s.lat, 'lng', s.lng), 'areaM2', ROUND(s.area),
          'people', l.people, 'places', s.places, 'leaderId', l.leader
        ) ORDER BY s.area DESC), '[]') FROM spots s JOIN heads l USING (cy, cx)) AS spots,
        (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT('ownerId', "userId", 'areaM2', ROUND(area))
          ORDER BY area DESC, "userId"), '[]')
          FROM (SELECT * FROM people ORDER BY area DESC, "userId" LIMIT ${worldLeaders}) top) AS leaders
    `;
    if (!found) return { areaM2: 0, people: 0, spots: [], leaders: [], owners: [] };
    const ids = [
      ...found.spots.map(({ leaderId }) => leaderId),
      ...found.leaders.map(({ ownerId }) => ownerId),
    ];
    return { ...found, owners: await this.owners([...new Set(ids)]) };
  }

  async mine(userId: string, now: Date = new Date()): Promise<MyTerritory> {
    const { timezone } = await this.user(userId);
    const monday = weekStart(localDate(now, timezone));
    const [owned, shield, week, lastWeekM] = await Promise.all([
      this.prisma.$queryRaw<{ areaM2: number }[]>`
        SELECT ${area} AS "areaM2" FROM (${ownedZones(
          Prisma.sql`z.zone IN (SELECT zone FROM "ZoneHeat" WHERE "userId" = ${userId}::uuid)`,
          now,
        )}) owned WHERE "userId" = ${userId}::uuid
      `,
      this.prisma.zoneHeat.aggregate({ where: { userId }, _max: { heatAt: true } }),
      this.prisma.run.aggregate({
        where: { userId, counts: true, date: { gte: toDbDate(monday) } },
        _sum: { distanceM: true },
        _count: true,
      }),
      this.weekDistance(userId, addDays(monday, -7)),
    ]);
    const shieldedUntil = shield._max.heatAt;
    return {
      areaM2: owned[0]?.areaM2 ?? 0,
      weekDistanceM: week._sum.distanceM ?? 0,
      weekRuns: week._count,
      league: runLeague(lastWeekM),
      shieldedUntil: shieldedUntil && shieldedUntil > now ? shieldedUntil.toISOString() : null,
    };
  }

  /** Los kilómetros de la semana entre quienes corrieron parecido la semana pasada. */
  async league(userId: string, now: Date = new Date()): Promise<RunLeagueBoard> {
    const { timezone } = await this.user(userId);
    const monday = weekStart(localDate(now, timezone));
    const league = runLeague(await this.weekDistance(userId, addDays(monday, -7)));
    const lastWeek = Prisma.sql`COALESCE(SUM(r."distanceM") FILTER (WHERE r.date < ${monday}::date), 0)`;
    const inLeague = {
      spark: Prisma.sql`${lastWeek} < 10000`,
      flame: Prisma.sql`${lastWeek} BETWEEN 10000 AND 25000`,
      furnace: Prisma.sql`${lastWeek} > 25000`,
    }[league];
    const rows = await this.prisma.$queryRaw<{ id: string; rank: number; distanceM: number }[]>`
      WITH board AS (
        SELECT r."userId" AS id,
          SUM(r."distanceM") FILTER (WHERE r.date >= ${monday}::date)::int AS "distanceM"
        FROM "Run" r
        WHERE r.counts AND r.date BETWEEN ${addDays(monday, -7)}::date AND ${addDays(monday, 6)}::date
        GROUP BY r."userId"
        HAVING ${inLeague} AND SUM(r."distanceM") FILTER (WHERE r.date >= ${monday}::date) > 0
      ), ranked AS (
        SELECT id, "distanceM", RANK() OVER (ORDER BY "distanceM" DESC)::int AS rank FROM board
      )
      SELECT * FROM ranked WHERE rank <= ${boardSize} OR id = ${userId}::uuid
      ORDER BY rank, id
      LIMIT ${boardSize + 1}
    `;
    const users = new Map(
      (
        await this.prisma.user.findMany({
          where: { id: { in: rows.map(({ id }) => id) } },
          select: userSummarySelect,
        })
      ).map((user) => [user.id, user]),
    );
    return {
      league,
      weekStart: monday,
      rows: rows.flatMap(({ id, rank, distanceM }) => {
        const user = users.get(id);
        return user ? [{ rank, user, distanceM }] : [];
      }),
    };
  }

  /**
   * La guerra de gyms de la semana en mi ciudad. Ordena por terreno por corredor, así un gym chico le
   * puede ganar a uno grande.
   */
  async gymWar(userId: string, now: Date = new Date()): Promise<GymWar> {
    const user = await this.user(userId);
    const city = user.gym?.city ?? user.city;
    const monday = weekStart(localDate(now, user.timezone));
    if (!city) return { city: null, weekStart: monday, gyms: [] };

    const rows = await this.prisma.$queryRaw<
      { gymId: string; name: string; areaM2: number; runners: number }[]
    >`
      WITH members AS (
        SELECT u.id, u."gymId" FROM "User" u JOIN "Gym" g ON g.id = u."gymId" WHERE g.city = ${city}
      ), owned AS (${ownedZones(
        Prisma.sql`z.zone IN (SELECT zone FROM "ZoneHeat" WHERE "userId" IN (SELECT id FROM members))`,
        now,
      )}), zones AS (
        SELECT m."gymId", ${area} AS total
        FROM owned o JOIN members m ON m.id = o."userId" GROUP BY m."gymId"
      ), runners AS (
        SELECT m."gymId", COUNT(DISTINCT m.id)::int AS total
        FROM members m JOIN "Run" r ON r."userId" = m.id AND r.counts AND r.date >= ${monday}::date
        GROUP BY m."gymId"
      )
      SELECT g.id AS "gymId", g.name, COALESCE(z.total, 0) AS "areaM2", COALESCE(r.total, 0) AS runners
      FROM "Gym" g LEFT JOIN zones z ON z."gymId" = g.id LEFT JOIN runners r ON r."gymId" = g.id
      WHERE g.city = ${city} AND (z.total > 0 OR r.total > 0 OR g.id = ${user.gymId}::uuid)
    `;
    const gyms = rows
      .map((gym) => ({
        ...gym,
        isMine: gym.gymId === user.gymId,
        competes: gym.runners >= gymWarMinRunners,
        areaPerRunnerM2: Math.round(gym.areaM2 / Math.max(1, gym.runners)),
      }))
      .sort(
        (a, b) =>
          Number(b.competes) - Number(a.competes) ||
          b.areaPerRunnerM2 - a.areaPerRunnerM2 ||
          b.areaM2 - a.areaM2 ||
          a.name.localeCompare(b.name),
      );
    return {
      city,
      weekStart: monday,
      gyms: gyms.map(({ competes, ...gym }, index) => ({
        ...gym,
        rank: competes ? index + 1 : null,
      })),
    };
  }

  /** Borra todas sus carreras y zonas (docs/17 §6). Los días de la racha quedan. */
  async erase(userId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.zoneHeat.deleteMany({ where: { userId } }),
      this.prisma.run.deleteMany({ where: { userId } }),
    ]);
  }

  // ─── Adentro ────────────────────────────────────────────────────────────────

  private async owners(ids: string[]): Promise<TerritoryMap['owners']> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { ...userSummarySelect, gym: { select: { name: true } } },
    });
    return users.map(({ gym, ...owner }) => ({ ...owner, gymName: gym?.name ?? null }));
  }

  private async user(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { timezone: true, city: true, gymId: true, gym: { select: { city: true } } },
    });
    if (!user) throw notFound('No encontramos ese usuario.');
    return user;
  }

  private async weekDistance(userId: string, monday: string): Promise<number> {
    const { _sum } = await this.prisma.run.aggregate({
      where: {
        userId,
        counts: true,
        date: { gte: toDbDate(monday), lte: toDbDate(addDays(monday, 6)) },
      },
      _sum: { distanceM: true },
    });
    return _sum.distanceM ?? 0;
  }

  /** Suma los grados y dice cómo quedó cada celda. */
  private async conquer(
    tx: Prisma.TransactionClient,
    userId: string,
    input: CreateRunRequest,
    date: string,
    now: Date,
  ): Promise<CreateRunResponse['zones']> {
    const ids = [...new Set(input.zones)].sort();
    if (ids.length === 0) return [];
    // Dos personas en la misma zona a la vez: de a una, así cada una ve bien de quién era.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('territory'))`;

    const rivals = new Map<string, number>();
    const mine = new Map<string, { heat: number; heatAt: Date; lastOn: string }>();
    for (const row of await tx.zoneHeat.findMany({ where: { zone: { in: ids } } })) {
      const heat = zoneHeat(row.heat, row.heatAt.getTime(), now.getTime());
      if (row.userId === userId) {
        mine.set(row.zone, { heat, heatAt: row.heatAt, lastOn: fromDbDate(row.lastOn) });
      } else if (heat >= minZoneHeat) {
        rivals.set(row.zone, Math.max(rivals.get(row.zone) ?? 0, heat));
      }
    }

    const results: CreateRunResponse['zones'] = [];
    const rows: Prisma.Sql[] = [];
    for (const zone of ids) {
      const before = mine.get(zone);
      const rival = rivals.get(zone) ?? 0;
      const had = before?.heat ?? 0;
      const again = before !== undefined && before.lastOn >= date;
      const heat = again ? had : Math.min(maxZoneHeat, had + loopHeat);
      const wasMine = had >= minZoneHeat && had > rival;
      const isMine = heat > rival;
      results.push({
        zone,
        result: !isMine ? 'contested' : wasMine ? 'reinforced' : rival > 0 ? 'stolen' : 'captured',
      });
      if (again) continue;
      // Con blindaje sigue sin enfriarse hasta que venza.
      const heatAt = before && before.heatAt > now ? before.heatAt : now;
      const { lat, lng } = zoneCenter(zone);
      rows.push(
        Prisma.sql`(${zone}, ${userId}::uuid, ${heat}::float8, ${heatAt}::timestamp, ${date}::date, ${lat}::float8, ${lng}::float8)`,
      );
    }
    // De a tandas: Postgres admite hasta 65.535 parámetros por consulta.
    for (let start = 0; start < rows.length; start += 1000) {
      await tx.$executeRaw`
        INSERT INTO "ZoneHeat" (zone, "userId", heat, "heatAt", "lastOn", lat, lng)
        VALUES ${Prisma.join(rows.slice(start, start + 1000))}
        ON CONFLICT (zone, "userId") DO UPDATE
        SET heat = EXCLUDED.heat, "heatAt" = EXCLUDED."heatAt", "lastOn" = EXCLUDED."lastOn"
      `;
    }
    return results;
  }
}

const preciseArea = Prisma.sql`SUM(${equatorZoneM2}::float8 * COS(RADIANS(lat)) ^ 2)`;
/** Los metros cuadrados de las filas: `areaM2`, en la base. */
const area = Prisma.sql`COALESCE(ROUND(${preciseArea}), 0)::int`;

/** Cada celda que cumple `where`, con su dueño. */
const ownedZones = (where: Prisma.Sql, now: Date) => Prisma.sql`
  SELECT zone, "userId", lat, lng FROM (
    SELECT DISTINCT ON (z.zone) z.zone, z."userId", z.lat, z.lng, ${heatNow(now)} AS heat
    FROM "ZoneHeat" z WHERE ${where}
    ORDER BY z.zone, heat DESC, z."userId"
  ) top WHERE heat >= ${minZoneHeat}
`;

/**
 * Juego limpio (docs/17 §5). El teléfono ya descarta los tramos en auto; esto frena lo que no puede
 * ser de una persona corriendo.
 */
function isPlausible(
  { startedAt, durationSec, distanceM, zones, mocked }: CreateRunRequest,
  now: Date,
): boolean {
  const start = Date.parse(startedAt);
  const age = now.getTime() - start;
  if (mocked || age > maxAgeMs) return false;
  if (start + durationSec * 1000 > now.getTime() + clockSkewMs) return false;
  if ((distanceM / durationSec) * 3.6 > maxRunSpeedKmh) return false;
  // Lo más que puede encerrar esa distancia es un círculo.
  return areaM2(zones) <= ((distanceM + 100) ** 2 / (4 * Math.PI)) * 1.1;
}

const toRun = (run: RunRow): Run => ({
  id: run.id,
  startedAt: run.startedAt.toISOString(),
  date: fromDbDate(run.date),
  durationSec: run.durationSec,
  distanceM: run.distanceM,
  counts: run.counts,
  capturedM2: run.capturedM2,
  stolenM2: run.stolenM2,
  reinforcedM2: run.reinforcedM2,
});
