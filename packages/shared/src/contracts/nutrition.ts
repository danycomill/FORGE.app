import { z } from 'zod';
import { activityLevels, foodKinds, meals, nutrients } from '../domain/nutrition';
import { localDateSchema } from './common';

/**
 * El respaldo de Comida (T-32): lo que se copia de un teléfono y se pega en otro. Se revisa entero
 * antes de guardarlo, porque puede venir cortado o de cualquier lado.
 */

const positive = z.number().finite().min(0).max(100_000);
const nutritionSchema = z
  .partialRecord(z.enum(nutrients), positive)
  .and(z.object({ kcal: positive, protein: positive, carbs: positive, fat: positive }));
const name = z.string().trim().min(1).max(200);

export const foodSchema = z.object({
  id: z.string().min(1).max(200),
  source: z.enum(['basic', 'off', 'own', 'recipe', 'quick']),
  kind: z.enum(foodKinds).optional(),
  imageUrl: z.url({ protocol: /^https$/ }).optional(),
  name,
  brand: z.string().max(200).optional(),
  unit: z.enum(['g', 'ml']),
  per100: nutritionSchema,
  serving: z.object({ label: z.string().max(60), amount: positive }).optional(),
  barcode: z.string().max(30).optional(),
});

export const recipeSchema = z.object({
  id: z.string().min(1),
  name,
  portions: z.number().int().min(1).max(100),
  items: z.array(z.object({ food: foodSchema, amount: positive })).max(100),
});

export const foodDaySchema = z.object({
  entries: z
    .array(
      z.object({
        id: z.string().min(1),
        meal: z.enum(meals),
        food: foodSchema,
        amount: positive,
      }),
    )
    .max(200),
  activities: z
    .array(z.object({ id: z.string().min(1), name, minutes: positive, kcal: positive }))
    .max(50),
  water: z.array(positive).max(200),
  goalKcal: positive.optional(),
});

const percent = z.number().min(0).max(100);
export const nutritionProfileSchema = z.object({
  sex: z.enum(['female', 'male', 'other']),
  birthDate: localDateSchema,
  heightCm: z.number().min(100).max(250),
  weightKg: z.number().min(20).max(400),
  activity: z.enum(activityLevels),
  goal: z.enum(['lose', 'keep', 'gain']),
  weeklyKg: z.number().min(0).max(1),
  targetKg: z.number().min(20).max(400).nullable(),
  adjustKcal: z.number().min(-1000).max(1000),
  split: z
    .object({ protein: percent, carbs: percent, fat: percent })
    .refine(({ protein, carbs, fat }) => protein + carbs + fat === 100),
});

export const weightEntrySchema = z.object({
  date: localDateSchema,
  kg: z.number().min(20).max(400),
});

export const foodBackupSchema = z.object({
  forge: z.literal('comida'),
  version: z.literal(1),
  profile: nutritionProfileSchema.nullable(),
  days: z.record(localDateSchema, foodDaySchema),
  own: z.array(foodSchema),
  recipes: z.array(recipeSchema),
  favorites: z.array(foodSchema),
  weights: z.array(weightEntrySchema),
});
export type FoodBackup = z.infer<typeof foodBackupSchema>;
