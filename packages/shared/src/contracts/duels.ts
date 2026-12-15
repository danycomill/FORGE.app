import { z } from 'zod';
import { dateTimeSchema, idSchema, paginated, userSummarySchema } from './common';
import { exerciseSchema } from './exercises';

/** Por ahora una sola modalidad: máximo de reps en 60 s (docs/06-camara-y-duelos.md §2.1). */
export const duelModes = ['max_reps_60s'] as const;
export const duelModeSchema = z.enum(duelModes);

export const duelStatuses = [
  'pending',
  'accepted',
  'completed',
  'declined',
  'expired',
  'cancelled',
] as const;
export const duelStatusSchema = z.enum(duelStatuses);

/** Horas que tiene el rival para responder o hacer su intento. */
export const DUEL_TTL_HOURS = 48;

/** ELO inicial de cada ejercicio y factor K. */
export const ELO_START = 1000;
export const ELO_K = 32;

/**
 * Resumen que manda la app al terminar un intento con cámara (T-20). Nunca video: solo números.
 * La API lo valida contra el anti-trampa (docs/06-camara-y-duelos.md §2.3).
 */
export const attemptSummarySchema = z.object({
  exerciseId: idSchema,
  reps: z.number().int().min(0).max(300),
  rejectedReps: z.number().int().min(0).max(300),
  durationSec: z.number().min(1).max(600),
  /** Porcentaje de técnica, de 0 a 100. */
  formScore: z.number().min(0).max(100),
  /** Segundos desde el inicio en que se completó cada rep. Uno por rep válida. */
  repTimestamps: z.array(z.number().min(0).max(600)).max(300),
  /** Ángulo mínimo y máximo por articulación, por ejemplo `{ "codo": [72, 171] }`. */
  angleSummary: z.record(z.string().max(40), z.tuple([z.number(), z.number()])),
  avgConfidence: z.number().min(0).max(1),
  device: z.string().trim().min(1).max(80),
  appVersion: z.string().trim().min(1).max(20),
});

/** Intento ya guardado. `flagged` = sospechoso: no suma a rankings ni récords. */
export const attemptSchema = z.object({
  id: idSchema,
  userId: idSchema,
  exerciseId: idSchema,
  reps: z.number().int(),
  rejectedReps: z.number().int(),
  durationSec: z.number(),
  formScore: z.number(),
  flagged: z.boolean(),
  createdAt: dateTimeSchema,
});

export const duelSchema = z.object({
  id: idSchema,
  challenger: userSummarySchema,
  opponent: userSummarySchema,
  exercise: exerciseSchema,
  mode: duelModeSchema,
  status: duelStatusSchema,
  betText: z.string().nullable(),
  expiresAt: dateTimeSchema,
  winnerId: idSchema.nullable(),
  createdAt: dateTimeSchema,
  completedAt: dateTimeSchema.nullable(),
  /** El intento del rival se oculta hasta que los dos terminaron. */
  attempts: z.array(attemptSchema),
  /** Cambio de ELO de cada uno al cerrarse el duelo. */
  eloChange: z.object({ challenger: z.number().int(), opponent: z.number().int() }).nullable(),
});

/** `POST /duels`: retar a alguien (T-21). */
export const createDuelRequestSchema = z.object({
  opponentId: idSchema,
  exerciseId: idSchema,
  mode: duelModeSchema.default('max_reps_60s'),
  betText: z.string().trim().max(120).optional(),
});

/** `GET /duels?status=`. Sin `status` devuelve todos. */
export const duelsQuerySchema = z.object({
  status: duelStatusSchema.optional(),
  cursor: z.string().min(1).max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const duelListSchema = paginated(duelSchema);

/** `POST /attempts`: test de récord en solitario, sin duelo (T-20). */
export const soloAttemptResponseSchema = z.object({
  attempt: attemptSchema,
  isRecord: z.boolean(),
});

export type DuelMode = z.infer<typeof duelModeSchema>;
export type DuelStatus = z.infer<typeof duelStatusSchema>;
export type AttemptSummary = z.infer<typeof attemptSummarySchema>;
export type Attempt = z.infer<typeof attemptSchema>;
export type Duel = z.infer<typeof duelSchema>;
export type CreateDuelRequest = z.infer<typeof createDuelRequestSchema>;
export type DuelsQuery = z.infer<typeof duelsQuerySchema>;
export type DuelList = z.infer<typeof duelListSchema>;
export type SoloAttemptResponse = z.infer<typeof soloAttemptResponseSchema>;
