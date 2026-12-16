import type { Exercise } from '@forge/shared';
import type { Exercise as ExerciseRow } from '../../generated/prisma/client';

export function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    muscleGroup: row.muscleGroup,
    equipment: row.equipment,
    trackingType: row.trackingType,
    poseSupported: row.poseSupported,
  };
}
