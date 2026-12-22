import { z } from 'zod';
import { dateTimeSchema, idSchema, localDateSchema, userSummarySchema } from './common';

export const dayStates = ['trained', 'rest', 'frozen', 'broken'] as const;
export const dayStateSchema = z.enum(dayStates);

/** Niveles de metal (docs/05-reglas.md §2). */
export const metalLevels = ['iron', 'steel', 'titanium', 'obsidian'] as const;
export const metalLevelSchema = z.enum(metalLevels);

/** Frío, caliente o fundido: en qué tercio del nivel está. */
export const heatStates = ['cold', 'hot', 'molten'] as const;
export const heatStateSchema = z.enum(heatStates);

/** Una celda del `WeekStrip`. `today` va punteado hasta que entrena. */
export const weekDaySchema = z.object({
  date: localDateSchema,
  state: dayStateSchema.nullable(),
  /** 0 a 1, para la intensidad del color. */
  intensity: z.number().min(0).max(1),
  isToday: z.boolean(),
});

/** `GET /me/forge` (T-14): todo lo que muestra Forja. */
export const forgeSchema = z.object({
  streakDays: z.number().int(),
  longestStreak: z.number().int(),
  shields: z.number().int().min(0).max(3),
  weeklyGoal: z.number().int(),
  trainedThisWeek: z.number().int(),
  temperature: z.number().int(),
  level: metalLevelSchema,
  heat: heatStateSchema,
  nextLevel: metalLevelSchema.nullable(),
  /** "Titanio en 3 días". `null` si ya está en el último nivel o no hay datos para estimar. */
  daysToNextLevel: z.number().int().nullable(),
  week: z.array(weekDaySchema).length(7),
});

/** Celda del calendario anual (`YearHeatmap`). */
export const calendarDaySchema = z.object({
  date: localDateSchema,
  state: dayStateSchema,
  volumeKg: z.number(),
  /** Entrenos terminados ese día, también los de menos de 10 minutos. */
  sessions: z.number().int(),
});

/** `GET /users/:id/stats` (T-14, T-16). */
export const userStatsSchema = z.object({
  userId: idSchema,
  /** El día de hoy en la zona horaria del usuario: el calendario termina acá. */
  today: localDateSchema,
  level: metalLevelSchema,
  heat: heatStateSchema,
  streakDays: z.number().int(),
  /** Los últimos 365 días con actividad, del más viejo al más nuevo. */
  calendar: z.array(calendarDaySchema),
  totals: z.object({
    workouts: z.number().int(),
    volumeKg: z.number(),
    trainingDays: z.number().int(),
  }),
  /** `RecordsWall`: peso máximo de los tres básicos, su total y el percentil en su ciudad. */
  recordsWall: z.object({
    squatKg: z.number().nullable(),
    benchKg: z.number().nullable(),
    deadliftKg: z.number().nullable(),
    totalKg: z.number().nullable(),
    /** "Top 8 %" → 8. `null` si no hay datos de su ciudad. */
    cityTopPercent: z.number().nullable(),
  }),
});

/** `GET /me/friends-training`: seguidos con un entreno activo. */
export const friendTrainingSchema = z.object({
  user: userSummarySchema,
  workoutId: idSchema,
  startedAt: dateTimeSchema,
  gymName: z.string().nullable(),
  lastSet: z
    .object({
      exerciseName: z.string(),
      weightKg: z.number().nullable(),
      reps: z.number().int().nullable(),
    })
    .nullable(),
});

export const friendsTrainingResponseSchema = z.object({ items: z.array(friendTrainingSchema) });

export type DayState = z.infer<typeof dayStateSchema>;
export type MetalLevel = z.infer<typeof metalLevelSchema>;
export type HeatState = z.infer<typeof heatStateSchema>;
export type WeekDay = z.infer<typeof weekDaySchema>;
export type Forge = z.infer<typeof forgeSchema>;
export type CalendarDay = z.infer<typeof calendarDaySchema>;
export type UserStats = z.infer<typeof userStatsSchema>;
export type FriendTraining = z.infer<typeof friendTrainingSchema>;
export type FriendsTrainingResponse = z.infer<typeof friendsTrainingResponseSchema>;
