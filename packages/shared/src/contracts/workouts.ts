import { z } from 'zod';
import { coordinatesSchema, dateTimeSchema, idSchema, kgSchema, paginated } from './common';
import { exerciseSchema } from './exercises';

/** Códigos de error propios de los entrenos (T-09). */
export const workoutErrorCodes = {
  /** `POST /workouts` con otro entreno en curso: hay uno activo por usuario. */
  alreadyActive: 'WORKOUT_ALREADY_ACTIVE',
  /** `GET /workouts/active` sin entreno en curso (404). */
  noActive: 'NO_ACTIVE_WORKOUT',
  /** Series, terminar o descartar sobre un entreno que ya terminó o se descartó. */
  notActive: 'WORKOUT_NOT_ACTIVE',
  /** Terminar sin ninguna serie marcada. */
  empty: 'WORKOUT_EMPTY',
  /** El `clientId` ya es de una serie de otro entreno. */
  setIdTaken: 'SET_ID_TAKEN',
} as const;

export const workoutStatuses = ['active', 'finished', 'discarded'] as const;
export const workoutStatusSchema = z.enum(workoutStatuses);

export const recordTypes = ['max_weight', 'est_1rm', 'max_reps', 'camera_reps'] as const;
export const recordTypeSchema = z.enum(recordTypes);

export const workoutSetSchema = z.object({
  /** UUID que genera la app: reenviar la misma serie no la duplica. */
  clientId: idSchema,
  exerciseId: idSchema,
  order: z.number().int().min(0),
  weightKg: z.number().nullable(),
  reps: z.number().int().nullable(),
  durationSec: z.number().int().nullable(),
  isPR: z.boolean(),
  completedAt: dateTimeSchema.nullable(),
});

export const workoutSchema = z.object({
  id: idSchema,
  userId: idSchema,
  routineId: idSchema.nullable(),
  gymId: idSchema.nullable(),
  gymName: z.string().nullable(),
  title: z.string(),
  status: workoutStatusSchema,
  startedAt: dateTimeSchema,
  endedAt: dateTimeSchema.nullable(),
  durationSec: z.number().int().nullable(),
  volumeKg: z.number(),
  setsCount: z.number().int(),
  prCount: z.number().int(),
  verified: z.boolean(),
  checkinDistanceM: z.number().int().nullable(),
  sets: z.array(workoutSetSchema),
  /** Los ejercicios que aparecen en `sets`, para no pedirlos aparte. */
  exercises: z.array(exerciseSchema),
});

/**
 * `POST /workouts`: empezar un entreno, vacío o desde una rutina (T-09). Con `location` se hace el
 * check-in (docs/05-reglas.md §4): la API guarda solo la distancia, nunca las coordenadas. Si se
 * verifica, el gym es el del check-in aunque venga otro en `gymId`.
 */
export const startWorkoutRequestSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  routineId: idSchema.optional(),
  gymId: idSchema.optional(),
  location: coordinatesSchema.optional(),
});

/** `PUT /workouts/:id/sets/:clientId`: crea o edita una serie (idempotente). */
export const upsertSetRequestSchema = z.object({
  exerciseId: idSchema,
  order: z.number().int().min(0).max(500),
  weightKg: kgSchema.nullable().default(null),
  reps: z.number().int().min(0).max(1000).nullable().default(null),
  durationSec: z.number().int().min(0).max(86_400).nullable().default(null),
  /** Marcada con ✓. Una serie sin completar no cuenta para volumen ni récords. */
  completedAt: dateTimeSchema.nullable().default(null),
});

/** `POST /workouts/:id/finish`. Con `publish` se crea el post en el feed. */
export const finishWorkoutRequestSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  publish: z.boolean().default(true),
  text: z.string().trim().max(500).optional(),
});

/** Récord logrado en el entreno. */
export const newRecordSchema = z.object({
  exerciseId: idSchema,
  type: recordTypeSchema,
  value: z.number(),
  previousValue: z.number().nullable(),
});

/** Respuesta de `POST /workouts/:id/finish`: el entreno cerrado y lo que logró. */
export const finishWorkoutResponseSchema = z.object({
  workout: workoutSchema,
  newRecords: z.array(newRecordSchema),
  postId: idSchema.nullable(),
});

/** `GET /workouts/:id/share`: lo que lleva la tarjeta para historias (T-26). Solo para su dueño. */
export const workoutShareSchema = z.object({
  workout: workoutSchema,
  /** "Sesión #312": qué número es entre sus entrenos terminados. */
  number: z.number().int().positive(),
  /** La racha de hoy. */
  streakDays: z.number().int(),
  /** Su publicación, para copiar el link. `null` si no la publicó. */
  postId: idSchema.nullable(),
});

/** `GET /users/:id/workouts`: lista sin series, paginada. */
export const workoutSummarySchema = workoutSchema.omit({ sets: true, exercises: true });
export const workoutListSchema = paginated(workoutSummarySchema);

/** `GET /me/records`. */
export const personalRecordSchema = z.object({
  id: idSchema,
  exerciseId: idSchema,
  type: recordTypeSchema,
  value: z.number(),
  weightKg: z.number().nullable(),
  reps: z.number().int().nullable(),
  verified: z.boolean(),
  achievedAt: dateTimeSchema,
});

export const myRecordsResponseSchema = z.object({
  items: z.array(personalRecordSchema),
  exercises: z.array(exerciseSchema),
});

export type WorkoutStatus = z.infer<typeof workoutStatusSchema>;
export type RecordType = z.infer<typeof recordTypeSchema>;
export type WorkoutSet = z.infer<typeof workoutSetSchema>;
export type Workout = z.infer<typeof workoutSchema>;
export type StartWorkoutRequest = z.infer<typeof startWorkoutRequestSchema>;
export type UpsertSetRequest = z.infer<typeof upsertSetRequestSchema>;
export type FinishWorkoutRequest = z.infer<typeof finishWorkoutRequestSchema>;
export type NewRecord = z.infer<typeof newRecordSchema>;
export type FinishWorkoutResponse = z.infer<typeof finishWorkoutResponseSchema>;
export type WorkoutShare = z.infer<typeof workoutShareSchema>;
export type WorkoutSummary = z.infer<typeof workoutSummarySchema>;
export type WorkoutList = z.infer<typeof workoutListSchema>;
export type PersonalRecord = z.infer<typeof personalRecordSchema>;
export type MyRecordsResponse = z.infer<typeof myRecordsResponseSchema>;
