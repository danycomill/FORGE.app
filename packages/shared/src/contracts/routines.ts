import { z } from 'zod';
import { dateTimeSchema, idSchema, paginated, userSummarySchema } from './common';
import { exerciseSchema } from './exercises';

/** Códigos de error propios de las rutinas (T-12). */
export const routineErrorCodes = {
  /** `POST /routines/:id/copy` sobre una rutina propia. */
  ownRoutine: 'ROUTINE_IS_YOURS',
} as const;

export const routineExerciseSchema = z.object({
  exerciseId: idSchema,
  order: z.number().int().min(0),
  targetSets: z.number().int(),
  /** Repeticiones por serie; en los ejercicios por tiempo, segundos. */
  targetReps: z.number().int(),
  notes: z.string().nullable(),
});

export const routineSchema = z.object({
  id: idSchema,
  author: userSummarySchema,
  title: z.string(),
  description: z.string().nullable(),
  isPublic: z.boolean(),
  copiedFromId: idSchema.nullable(),
  copiesCount: z.number().int(),
  createdAt: dateTimeSchema,
  updatedAt: dateTimeSchema,
  items: z.array(routineExerciseSchema),
  exercises: z.array(exerciseSchema),
});

const routineItemInputSchema = z.object({
  exerciseId: idSchema,
  targetSets: z.number().int().min(1).max(20),
  targetReps: z.number().int().min(1).max(100),
  notes: z.string().trim().max(200).optional(),
});

/**
 * `POST /routines` y `PUT /routines/:id` (T-12). El orden de `items` es el orden de la rutina; al
 * editar se reemplaza la lista entera.
 */
export const saveRoutineRequestSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Ponle un nombre a la rutina.')
    .max(80, 'Usa como máximo 80 caracteres.'),
  description: z.string().trim().max(500, 'Usa como máximo 500 caracteres.').optional(),
  items: z
    .array(routineItemInputSchema)
    .min(1, 'Agrega al menos un ejercicio.')
    .max(30, 'Una rutina tiene hasta 30 ejercicios.'),
});

/**
 * `GET /routines`: todas las mías. `GET /users/:id/routines`: solo las públicas, también para el
 * dueño, porque es lo que muestra su perfil.
 */
export const routineSummarySchema = routineSchema.omit({ items: true, exercises: true }).extend({
  exercisesCount: z.number().int(),
});
export const routineListSchema = paginated(routineSummarySchema);

/** `POST /routines/:id/publish`: la hace pública y crea el post. */
export const publishRoutineRequestSchema = z.object({
  text: z.string().trim().max(500).optional(),
});

/** Respuesta de `POST /routines/:id/publish`. Publicarla de nuevo devuelve el mismo post. */
export const publishRoutineResponseSchema = z.object({
  routine: routineSchema,
  postId: idSchema,
});

export type RoutineExercise = z.infer<typeof routineExerciseSchema>;
export type Routine = z.infer<typeof routineSchema>;
export type SaveRoutineRequest = z.infer<typeof saveRoutineRequestSchema>;
export type RoutineSummary = z.infer<typeof routineSummarySchema>;
export type RoutineList = z.infer<typeof routineListSchema>;
export type PublishRoutineRequest = z.infer<typeof publishRoutineRequestSchema>;
export type PublishRoutineResponse = z.infer<typeof publishRoutineResponseSchema>;
