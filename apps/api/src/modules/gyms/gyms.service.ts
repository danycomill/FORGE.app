import { Injectable } from '@nestjs/common';
import {
  boundingBox,
  byDistance,
  CHECKIN_RADIUS_M,
  checkinGym,
  gymErrorCodes,
  placeAfterGymChange,
  type Coordinates,
  type CreateGymRequest,
  type Gym,
  type GymsQuery,
  type GymsResponse,
  type MyGymResponse,
} from '@forge/shared';
import { conflict, notFound } from '../../common/errors';
import { normalize, plain } from '../../common/text-search';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

type Db = Prisma.TransactionClient;

export type Checkin = { gymId: string | null; verified: boolean; distanceM: number | null };

const MAX_RESULTS = 30;

/**
 * Hasta dónde se guarda la distancia de un check-in que no alcanzó. Más lejos no dice nada del gym
 * y sí de dónde está la persona: los entrenos terminados son públicos.
 */
const NEARBY_M = 1_000;

const gymSelect = {
  id: true,
  name: true,
  address: true,
  city: true,
  country: true,
  lat: true,
  lng: true,
} satisfies Prisma.GymSelect;

@Injectable()
export class GymsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Cada palabra tiene que estar en el nombre, la dirección o la ciudad: "smartfit palermo". */
  async search({ query, near }: GymsQuery): Promise<GymsResponse> {
    const words = normalize(query ?? '')
      .split(/\s+/)
      .filter(Boolean);
    const text = plain(Prisma.sql`CONCAT_WS(' ', name, address, city)`);
    const matches = words.map((word) => Prisma.sql`STRPOS(${text}, ${word}) > 0`);
    const where = matches.length
      ? Prisma.sql`WHERE ${Prisma.join(matches, ' AND ')}`
      : Prisma.empty;
    const order = near
      ? Prisma.sql`
          POWER(SIN(RADIANS(lat - ${near.lat}::float8) / 2), 2)
          + COS(RADIANS(${near.lat}::float8)) * COS(RADIANS(lat))
          * POWER(SIN(RADIANS(lng - ${near.lng}::float8) / 2), 2), id`
      : Prisma.sql`${plain(Prisma.sql`name`)}, id`;
    const items = await this.prisma.$queryRaw<Gym[]>`
      SELECT id, name, address, city, country, lat, lng FROM "Gym"
      ${where} ORDER BY ${order} LIMIT ${MAX_RESULTS}
    `;
    return { items: near ? byDistance(near, items) : items };
  }

  /** Crea un gym. Si ya hay uno con ese nombre al lado, es el mismo: dos fichas parten el ranking. */
  async create(userId: string, input: CreateGymRequest): Promise<Gym> {
    return this.prisma.$transaction(async (tx) => {
      // De a uno: dos toques seguidos en "Crear" no dejan dos gyms.
      await tx.$queryRaw`SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtext('gym-create'))) l`;
      const name = normalize(input.name);
      const nearby = await this.within(input, CHECKIN_RADIUS_M, tx);
      if (nearby.some((gym) => normalize(gym.name) === name)) {
        throw conflict(gymErrorCodes.alreadyExists, 'Ese gym ya existe. Búscalo por su nombre.');
      }
      return tx.gym.create({ data: { ...input, createdById: userId }, select: gymSelect });
    });
  }

  /** Elige mi gym. La ciudad y el país del perfil lo siguen (docs/05-reglas.md §5). */
  async setMine(userId: string, gymId: string | null): Promise<MyGymResponse> {
    const place = { city: true, country: true } as const;
    const [gym, profile] = await Promise.all([
      gymId ? this.prisma.gym.findUnique({ where: { id: gymId }, select: gymSelect }) : null,
      this.prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { ...place, gym: { select: place } },
      }),
    ]);
    if (gymId && !gym) throw notFound('No encontramos ese gym.');
    const { city, country } = await this.prisma.user.update({
      where: { id: userId },
      data: { gymId, ...placeAfterGymChange(profile, profile.gym, gym) },
      select: place,
    });
    return { gym, city, country };
  }

  /** Check-in (docs/05-reglas.md §4). Devuelve solo el resultado: la ubicación no sale de acá. */
  async checkin(location: Coordinates, myGymId: string | null, tx: Db): Promise<Checkin> {
    const nearby = await this.within(location, NEARBY_M, tx);
    const gym = checkinGym(location, nearby, myGymId, CHECKIN_RADIUS_M);
    return {
      gymId: gym?.id ?? null,
      verified: gym !== null,
      distanceM: gym?.distanceM ?? nearby[0]?.distanceM ?? null,
    };
  }

  /** Gyms a esa distancia o menos, del más cercano al más lejano. */
  private async within(from: Coordinates, radiusM: number, tx: Db) {
    const box = boundingBox(from, radiusM);
    const gyms = await tx.gym.findMany({
      where: {
        lat: { gte: box.minLat, lte: box.maxLat },
        lng: { gte: box.minLng, lte: box.maxLng },
      },
      select: gymSelect,
    });
    return byDistance(from, gyms).filter((gym) => gym.distanceM <= radiusM);
  }
}
