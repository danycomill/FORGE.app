import { z } from 'zod';
import { dateTimeSchema, idSchema } from './common';

export const muscleGroups = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'full_body',
  'cardio',
] as const;

export const equipments = [
  'barbell',
  'dumbbell',
  'machine',
  'cable',
  'kettlebell',
  'bodyweight',
  'band',
  'other',
] as const;

/** Cómo se registra una serie: peso y reps, solo reps, o tiempo. */
export const trackingTypes = ['weight_reps', 'reps', 'time'] as const;

export const muscleGroupSchema = z.enum(muscleGroups);
export const equipmentSchema = z.enum(equipments);
export const trackingTypeSchema = z.enum(trackingTypes);

export const exerciseSchema = z.object({
  id: idSchema,
  slug: z.string(),
  name: z.string(),
  muscleGroup: muscleGroupSchema,
  equipment: equipmentSchema,
  trackingType: trackingTypeSchema,
  poseSupported: z.boolean(),
});

/** `GET /exercises`: búsqueda y filtros (T-09). Devuelve el catálogo entero, sin paginar. */
export const exercisesQuerySchema = z.object({
  query: z.string().trim().max(60).optional(),
  muscleGroup: muscleGroupSchema.optional(),
  equipment: equipmentSchema.optional(),
  poseSupported: z.stringbool().optional(),
});

export const exercisesResponseSchema = z.object({ items: z.array(exerciseSchema) });

/** Una serie hecha en el pasado. */
export const pastSetSchema = z.object({
  weightKg: z.number().nullable(),
  reps: z.number().int().nullable(),
  durationSec: z.number().int().nullable(),
});

/**
 * `GET /exercises/:id/history`: la columna "Anterior" y el Modo Fantasma de T-11.
 * `lastSets` son las series de la última sesión con ese ejercicio.
 */
export const exerciseHistorySchema = z.object({
  exerciseId: idSchema,
  lastPerformedAt: dateTimeSchema.nullable(),
  lastSets: z.array(pastSetSchema),
  best: z.object({
    maxWeightKg: z.number().nullable(),
    est1rmKg: z.number().nullable(),
    maxReps: z.number().int().nullable(),
  }),
});

export type MuscleGroup = z.infer<typeof muscleGroupSchema>;
export type Equipment = z.infer<typeof equipmentSchema>;
export type TrackingType = z.infer<typeof trackingTypeSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;
export type ExercisesQuery = z.infer<typeof exercisesQuerySchema>;
export type ExercisesResponse = z.infer<typeof exercisesResponseSchema>;
export type PastSet = z.infer<typeof pastSetSchema>;
export type ExerciseHistory = z.infer<typeof exerciseHistorySchema>;
