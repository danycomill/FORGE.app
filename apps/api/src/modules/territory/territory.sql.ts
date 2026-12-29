import { heatHalfLifeMs, shieldMs } from '@forge/shared';
import { Prisma } from '../../generated/prisma/client';

/** Los grados de la fila `z` en este momento: la misma cuenta que `zoneHeat`, en la base. */
export const heatNow = (now: Date): Prisma.Sql => Prisma.sql`
  z.heat * POWER(0.5, GREATEST(0, EXTRACT(EPOCH FROM ${now}::timestamp - z."heatAt")::float8)
    / ${heatHalfLifeMs / 1000}::float8)
`;

/**
 * Blindaje (docs/17 §3): un entreno verificado en su propio gym frena el enfriamiento de todas sus
 * zonas por 48 h.
 */
export async function shieldZones(
  tx: Prisma.TransactionClient,
  userId: string,
  gymId: string,
  now: Date,
): Promise<void> {
  await tx.$executeRaw`
    UPDATE "ZoneHeat" z
    SET heat = ${heatNow(now)},
      "heatAt" = GREATEST(z."heatAt", ${new Date(now.getTime() + shieldMs)}::timestamp)
    FROM "User" u
    WHERE z."userId" = ${userId}::uuid AND u.id = z."userId" AND u."gymId" = ${gymId}::uuid
  `;
}
