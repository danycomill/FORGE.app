import type { Equipment, MuscleGroup, TrackingType } from '../../src/generated/prisma/client';

type SeedExercise = {
  slug: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  trackingType: TrackingType;
  poseSupported?: boolean;
};

const w = (
  slug: string,
  name: string,
  muscleGroup: MuscleGroup,
  equipment: Equipment,
): SeedExercise => ({ slug, name, muscleGroup, equipment, trackingType: 'weight_reps' });

const r = (
  slug: string,
  name: string,
  muscleGroup: MuscleGroup,
  poseSupported = false,
): SeedExercise => ({
  slug,
  name,
  muscleGroup,
  equipment: 'bodyweight',
  trackingType: 'reps',
  poseSupported,
});

const t = (
  slug: string,
  name: string,
  muscleGroup: MuscleGroup,
  equipment: Equipment = 'bodyweight',
): SeedExercise => ({
  slug,
  name,
  muscleGroup,
  equipment,
  trackingType: 'time',
});

/**
 * Catálogo inicial. Los `slug` son estables: los usan las reglas de cámara
 * (packages/shared/src/exercises/rules.ts) y las métricas de Ligas (sentadilla, banca, peso muerto).
 */
export const exercises: SeedExercise[] = [
  // Pecho
  w('press-banca', 'Press de banca', 'chest', 'barbell'),
  w('press-banca-inclinado', 'Press de banca inclinado', 'chest', 'barbell'),
  w('press-banca-declinado', 'Press de banca declinado', 'chest', 'barbell'),
  w('press-mancuernas', 'Press con mancuernas', 'chest', 'dumbbell'),
  w('press-inclinado-mancuernas', 'Press inclinado con mancuernas', 'chest', 'dumbbell'),
  w('aperturas-mancuernas', 'Aperturas con mancuernas', 'chest', 'dumbbell'),
  w('cruce-poleas', 'Cruce de poleas', 'chest', 'cable'),
  w('press-pecho-maquina', 'Press de pecho en máquina', 'chest', 'machine'),
  w('pec-deck', 'Pec deck', 'chest', 'machine'),
  r('flexiones', 'Flexiones', 'chest', true),
  r('flexiones-diamante', 'Flexiones diamante', 'triceps'),
  r('fondos-paralelas', 'Fondos en paralelas', 'chest'),

  // Espalda
  w('peso-muerto', 'Peso muerto', 'back', 'barbell'),
  w('remo-barra', 'Remo con barra', 'back', 'barbell'),
  w('remo-mancuerna', 'Remo con mancuerna', 'back', 'dumbbell'),
  w('remo-polea-baja', 'Remo en polea baja', 'back', 'cable'),
  w('remo-maquina', 'Remo en máquina', 'back', 'machine'),
  w('jalon-pecho', 'Jalón al pecho', 'back', 'cable'),
  w('jalon-agarre-cerrado', 'Jalón con agarre cerrado', 'back', 'cable'),
  w('pullover-polea', 'Pullover en polea', 'back', 'cable'),
  w('remo-t', 'Remo en T', 'back', 'barbell'),
  w('peso-muerto-rack', 'Peso muerto desde rack', 'back', 'barbell'),
  r('dominadas', 'Dominadas', 'back', true),
  r('dominadas-supinas', 'Dominadas supinas', 'back'),
  r('remo-invertido', 'Remo invertido', 'back'),
  r('hiperextensiones', 'Hiperextensiones', 'back'),

  // Hombros
  w('press-militar', 'Press militar', 'shoulders', 'barbell'),
  w('press-hombros-mancuernas', 'Press de hombros con mancuernas', 'shoulders', 'dumbbell'),
  w('press-arnold', 'Press Arnold', 'shoulders', 'dumbbell'),
  w('elevaciones-laterales', 'Elevaciones laterales', 'shoulders', 'dumbbell'),
  w('elevaciones-laterales-polea', 'Elevaciones laterales en polea', 'shoulders', 'cable'),
  w('elevaciones-frontales', 'Elevaciones frontales', 'shoulders', 'dumbbell'),
  w('pajaros', 'Pájaros (deltoides posterior)', 'shoulders', 'dumbbell'),
  w('face-pull', 'Face pull', 'shoulders', 'cable'),
  w('remo-al-menton', 'Remo al mentón', 'shoulders', 'barbell'),
  w('press-hombros-maquina', 'Press de hombros en máquina', 'shoulders', 'machine'),
  w('encogimientos', 'Encogimientos de hombros', 'shoulders', 'dumbbell'),

  // Bíceps
  w('curl-barra', 'Curl con barra', 'biceps', 'barbell'),
  w('curl-mancuernas', 'Curl con mancuernas', 'biceps', 'dumbbell'),
  w('curl-martillo', 'Curl martillo', 'biceps', 'dumbbell'),
  w('curl-predicador', 'Curl predicador', 'biceps', 'barbell'),
  w('curl-polea', 'Curl en polea', 'biceps', 'cable'),
  w('curl-concentrado', 'Curl concentrado', 'biceps', 'dumbbell'),
  w('curl-barra-z', 'Curl con barra Z', 'biceps', 'barbell'),

  // Tríceps
  w('press-frances', 'Press francés', 'triceps', 'barbell'),
  w('extension-triceps-polea', 'Extensión de tríceps en polea', 'triceps', 'cable'),
  w('extension-triceps-cuerda', 'Extensión de tríceps con cuerda', 'triceps', 'cable'),
  w('extension-triceps-mancuerna', 'Extensión de tríceps con mancuerna', 'triceps', 'dumbbell'),
  w('press-banca-cerrado', 'Press de banca agarre cerrado', 'triceps', 'barbell'),
  w('patada-triceps', 'Patada de tríceps', 'triceps', 'dumbbell'),
  r('fondos-banco', 'Fondos en banco', 'triceps'),

  // Antebrazos
  w('curl-muneca', 'Curl de muñeca', 'forearms', 'barbell'),
  t('colgarse-barra', 'Colgarse de la barra', 'forearms'),

  // Core
  t('plancha', 'Plancha', 'core'),
  t('plancha-lateral', 'Plancha lateral', 'core'),
  r('abdominales', 'Abdominales', 'core'),
  r('crunch-bicicleta', 'Crunch bicicleta', 'core'),
  r('elevacion-piernas', 'Elevación de piernas colgado', 'core'),
  w('crunch-polea', 'Crunch en polea', 'core', 'cable'),
  r('rueda-abdominal', 'Rueda abdominal', 'core'),
  r('russian-twist', 'Giros rusos', 'core'),
  r('mountain-climbers', 'Escaladores', 'core'),

  // Piernas: cuádriceps
  w('sentadilla', 'Sentadilla con barra', 'quads', 'barbell'),
  w('sentadilla-frontal', 'Sentadilla frontal', 'quads', 'barbell'),
  w('sentadilla-goblet', 'Sentadilla goblet', 'quads', 'kettlebell'),
  w('prensa', 'Prensa de piernas', 'quads', 'machine'),
  w('sentadilla-hack', 'Sentadilla hack', 'quads', 'machine'),
  w('extension-cuadriceps', 'Extensión de cuádriceps', 'quads', 'machine'),
  w('zancadas', 'Zancadas con mancuernas', 'quads', 'dumbbell'),
  w('sentadilla-bulgara', 'Sentadilla búlgara', 'quads', 'dumbbell'),
  r('sentadillas', 'Sentadillas (peso corporal)', 'quads', true),
  r('sentadilla-salto', 'Sentadilla con salto', 'quads'),

  // Piernas: isquios, glúteos y gemelos
  w('peso-muerto-rumano', 'Peso muerto rumano', 'hamstrings', 'barbell'),
  w('curl-femoral-tumbado', 'Curl femoral tumbado', 'hamstrings', 'machine'),
  w('curl-femoral-sentado', 'Curl femoral sentado', 'hamstrings', 'machine'),
  w('hip-thrust', 'Hip thrust', 'glutes', 'barbell'),
  w('patada-gluteo-polea', 'Patada de glúteo en polea', 'glutes', 'cable'),
  w('abductores-maquina', 'Abductores en máquina', 'glutes', 'machine'),
  r('puente-gluteo', 'Puente de glúteo', 'glutes'),
  w('elevacion-gemelos-pie', 'Elevación de gemelos de pie', 'calves', 'machine'),
  w('elevacion-gemelos-sentado', 'Elevación de gemelos sentado', 'calves', 'machine'),

  // Cuerpo completo y cardio
  w('kettlebell-swing', 'Swing con kettlebell', 'full_body', 'kettlebell'),
  w('clean', 'Cargada (clean)', 'full_body', 'barbell'),
  w('thruster', 'Thruster', 'full_body', 'barbell'),
  r('burpees', 'Burpees', 'full_body'),
  t('cinta', 'Cinta', 'cardio', 'machine'),
  t('bicicleta-fija', 'Bicicleta fija', 'cardio', 'machine'),
  t('remo-ergometro', 'Remo ergómetro', 'cardio', 'machine'),
  t('eliptica', 'Elíptica', 'cardio', 'machine'),
  t('saltar-soga', 'Saltar la soga', 'cardio', 'other'),
];
