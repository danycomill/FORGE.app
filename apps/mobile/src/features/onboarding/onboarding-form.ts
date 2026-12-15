import { kgSchema, parseDecimal, updateMeRequestSchema, weeklyGoalSchema } from '@forge/shared';
import { z } from 'zod';

/** Datos del onboarding, con los mismos límites que `PATCH /me` (packages/shared). */
export const onboardingFormSchema = z.object({
  displayName: updateMeRequestSchema.shape.displayName.unwrap(),
  weeklyGoal: weeklyGoalSchema,
  /** Se escribe con coma o punto decimal. Vacío es "sin peso". */
  bodyweight: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || parseDecimal(value) !== null,
      'Escribe tu peso en kilos, por ejemplo 72,5.',
    )
    .transform((value) => (value === '' ? null : parseDecimal(value)))
    .pipe(kgSchema.nullable()),
});

export type OnboardingFormValues = z.output<typeof onboardingFormSchema>;
