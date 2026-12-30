import { z } from 'zod';
import { maxRunZones, runLeagues } from '../domain/territory';
import {
  coordinatesSchema,
  dateTimeSchema,
  idSchema,
  latitudeSchema,
  localDateSchema,
  longitudeSchema,
  paginated,
  userSummarySchema,
} from './common';

/** Territorio (docs/17-corredores.md). */

/** `"q_r"`: la columna y la fila de una celda de la grilla. */
export const zoneIdSchema = z.string().regex(/^(0|-?[1-9]\d{0,5})_(0|-?[1-9]\d{0,5})$/);

/**
 * `POST /runs`. El recorrido no viaja: solo las celdas que encerraron sus vueltas. Es
 * estricto a propósito: si llega cualquier otra cosa, se rechaza en vez de ignorarla.
 */
export const createRunRequestSchema = z.strictObject({
  /** Lo genera el teléfono: mandarla dos veces no la duplica. */
  id: idSchema,
  startedAt: dateTimeSchema,
  /** Sin las pausas. */
  durationSec: z
    .number()
    .int()
    .min(1)
    .max(24 * 60 * 60),
  distanceM: z.number().int().min(0).max(200_000),
  zones: z.array(zoneIdSchema).max(maxRunZones),
  /** El teléfono informó una ubicación simulada. */
  mocked: z.boolean(),
});

export const runSchema = z.object({
  id: idSchema,
  startedAt: dateTimeSchema,
  date: localDateSchema,
  durationSec: z.number().int(),
  distanceM: z.number().int(),
  /** `false` si fue demasiado rápida o con ubicación simulada: se guarda, pero no suma nada. */
  counts: z.boolean(),
  /** Metros cuadrados libres que pasaron a ser suyos. */
  capturedM2: z.number().int(),
  /** Los que eran de otra persona. */
  stolenM2: z.number().int(),
  /** Los que ya eran suyos. */
  reinforcedM2: z.number().int(),
});

/** Cómo quedó cada celda. `contested`: sumó grados, pero sigue siendo de otra persona. */
export const zoneResultSchema = z.enum(['captured', 'stolen', 'reinforced', 'contested']);

export const createRunResponseSchema = z.object({
  run: runSchema,
  /** Vacío si la carrera ya se había guardado. */
  zones: z.array(z.object({ zone: zoneIdSchema, result: zoneResultSchema })),
});

/** `GET /runs`: las propias, de la más nueva a la más vieja. */
export const runListSchema = paginated(runSchema);

/** `GET /territory/map`: la parte del mapa que se está mirando. */
export const territoryMapQuerySchema = z
  .object({
    minLat: z.coerce.number().pipe(latitudeSchema),
    maxLat: z.coerce.number().pipe(latitudeSchema),
    minLng: z.coerce.number().pipe(longitudeSchema),
    maxLng: z.coerce.number().pipe(longitudeSchema),
  })
  .refine((box) => box.minLat < box.maxLat && box.minLng < box.maxLng, {
    error: 'La parte del mapa no es válida.',
  })
  .refine((box) => box.maxLat - box.minLat <= 0.5 && box.maxLng - box.minLng <= 0.5, {
    error: 'Acerca el mapa para ver los territorios.',
  });

/** Los territorios con su dueño, y los dueños aparte para no repetirlos en cada uno. */
export const territoryMapSchema = z.object({
  /** Del más grande al más chico. */
  territories: z.array(
    z.object({
      ownerId: idSchema,
      areaM2: z.number().int(),
      /** El promedio de sus celdas. */
      heat: z.number().int().min(0),
      /** El contorno y sus huecos, en `[lng, lat]`. */
      rings: z.array(z.array(z.tuple([z.number(), z.number()]))),
      /** Un punto que está adentro. */
      center: coordinatesSchema,
    }),
  ),
  owners: z.array(userSummarySchema.extend({ gymName: z.string().nullable() })),
});

/** De cuántos grados es cada cuadro del mapa lejano: de una ciudad a un continente. */
export const worldSteps = [0.1, 0.25, 0.5, 1, 2, 4, 8, 16, 32] as const;
/** Más cuadros que estos no entran en una pantalla. */
const maxWorldCells = 600;

/** `GET /territory/world`: lo conquistado visto de lejos, juntado de a cuadros. */
export const territoryWorldQuerySchema = z
  .object({
    minLat: z.coerce.number().pipe(latitudeSchema),
    maxLat: z.coerce.number().pipe(latitudeSchema),
    minLng: z.coerce.number().pipe(longitudeSchema),
    maxLng: z.coerce.number().pipe(longitudeSchema),
    step: z.coerce.number().pipe(z.literal(worldSteps)),
  })
  .refine((box) => box.minLat < box.maxLat && box.minLng < box.maxLng, {
    error: 'La parte del mapa no es válida.',
  })
  .refine(
    ({ minLat, maxLat, minLng, maxLng, step }) =>
      ((maxLat - minLat) / step + 1) * ((maxLng - minLng) / step + 1) <= maxWorldCells,
    { error: 'Esa parte del mapa es muy grande para ese detalle.' },
  );

export const territoryWorldSchema = z.object({
  /** Todo lo conquistado en esta parte del mapa, y entre cuántas personas. */
  areaM2: z.number().int(),
  people: z.number().int(),
  /** De la más conquistada a la menos. */
  spots: z.array(
    z.object({
      /** Un lugar con territorio de verdad: donde más hay, no el medio del cuadro. */
      center: coordinatesSchema,
      areaM2: z.number().int(),
      people: z.number().int(),
      /** Cuántos lugares distintos junta. Con uno solo ya se puede ir directo. */
      places: z.number().int(),
      /** Quién tiene más. */
      leaderId: idSchema,
    }),
  ),
  /** Quienes más tienen en esta parte del mapa. */
  leaders: z.array(z.object({ ownerId: idSchema, areaM2: z.number().int() })),
  owners: z.array(userSummarySchema.extend({ gymName: z.string().nullable() })),
});

export const runLeagueSchema = z.enum(runLeagues);

/** `GET /territory/me`. */
export const myTerritorySchema = z.object({
  areaM2: z.number().int(),
  weekDistanceM: z.number().int(),
  weekRuns: z.number().int(),
  league: runLeagueSchema,
  /** Hasta cuándo no se enfría su territorio. `null` sin blindaje. */
  shieldedUntil: dateTimeSchema.nullable(),
});

/** `GET /territory/league`: la semana en mi liga. */
export const runLeagueBoardSchema = z.object({
  league: runLeagueSchema,
  weekStart: localDateSchema,
  /** Los primeros 50, y yo aunque no esté entre ellos. */
  rows: z.array(
    z.object({ rank: z.number().int(), user: userSummarySchema, distanceM: z.number().int() }),
  ),
});

/** `GET /territory/gyms`: la guerra de gyms de mi ciudad en la semana. */
export const gymWarSchema = z.object({
  /** `null` si no tengo gym ni ciudad. */
  city: z.string().nullable(),
  weekStart: localDateSchema,
  gyms: z.array(
    z.object({
      gymId: idSchema,
      name: z.string(),
      isMine: z.boolean(),
      areaM2: z.number().int(),
      /** Quienes corrieron esta semana. */
      runners: z.number().int(),
      areaPerRunnerM2: z.number().int(),
      /** `null` si todavía le faltan corredores para competir. */
      rank: z.number().int().nullable(),
    }),
  ),
});

export type CreateRunRequest = z.infer<typeof createRunRequestSchema>;
export type CreateRunResponse = z.infer<typeof createRunResponseSchema>;
export type Run = z.infer<typeof runSchema>;
export type RunList = z.infer<typeof runListSchema>;
export type ZoneResult = z.infer<typeof zoneResultSchema>;
export type TerritoryMapQuery = z.infer<typeof territoryMapQuerySchema>;
export type TerritoryMap = z.infer<typeof territoryMapSchema>;
export type TerritoryWorldQuery = z.infer<typeof territoryWorldQuerySchema>;
export type TerritoryWorld = z.infer<typeof territoryWorldSchema>;
export type MyTerritory = z.infer<typeof myTerritorySchema>;
export type RunLeagueBoard = z.infer<typeof runLeagueBoardSchema>;
export type GymWar = z.infer<typeof gymWarSchema>;
