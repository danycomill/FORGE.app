import type { TrackingType } from '../contracts/exercises';
import type { RecordType } from '../contracts/workouts';

/**
 * Volumen y récords de un entreno (docs/05-reglas.md §3). La app los usa para el header y el tag
 * "PR" en vivo (T-11) y la API para cerrar el entreno (T-09): al ser la misma función, coinciden.
 */

/** Lo mínimo de una serie para calcular volumen y récords. */
export type SetValues = {
  weightKg: number | null;
  reps: number | null;
  /** Marcada con ✓. Las demás no cuentan para nada. */
  completed: boolean;
};

/** Marca vigente de cada tipo para un ejercicio. Un tipo que falta todavía no tiene marca. */
export type RecordMarks = Partial<Record<RecordType, number>>;

/** Récord que logra un entreno: la mejor marca de un tipo, si supera la anterior. */
export type DetectedRecord = {
  type: RecordType;
  value: number;
  previousValue: number | null;
  /** Posición, dentro de las series recibidas, de la serie que lo logró. */
  setIndex: number;
};

export type RecordDetection = {
  /** Una entrada por serie, en el mismo orden: si superó la marca vigente en ese momento. */
  isPR: boolean[];
  records: DetectedRecord[];
};

/** Tipos de récord según cómo se registra el ejercicio. `camera_reps` solo sale de la cámara. */
export const recordTypesByTracking: Record<TrackingType, readonly RecordType[]> = {
  weight_reps: ['max_weight', 'est_1rm'],
  reps: ['max_reps'],
  time: [],
};

/**
 * Los récords de un entreno para mostrar en una publicación y en el resumen: uno por ejercicio. Va el
 * peso máximo, que se entiende sin explicar, y el 1RM estimado solo si es lo único que mejoró.
 */
export function mainRecords<T extends { exerciseName: string; type: RecordType }>(
  records: readonly T[],
): T[] {
  const byExercise = new Map<string, T>();
  for (const record of records) {
    const shown = byExercise.get(record.exerciseName);
    if (!shown || shown.type === 'est_1rm') byExercise.set(record.exerciseName, record);
  }
  return [...byExercise.values()];
}

/** Minutos mínimos para que un entreno cuente como día entrenado (docs/05-reglas.md §1). */
export const trainedDayMinDurationSec = 10 * 60;

/** Redondea a 2 decimales, como se guardan los kilos en la base. */
export function roundKg(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** 1RM estimado con Epley: `peso × (1 + reps / 30)`, a 2 decimales. */
export function estimateOneRepMaxKg(weightKg: number, reps: number): number {
  return roundKg(weightKg * (1 + reps / 30));
}

/** Kilos de una serie: peso × reps. Cero si no está marcada o le falta el peso o las reps. */
export function setVolumeKg(set: SetValues): number {
  if (!set.completed || set.weightKg === null || set.reps === null) return 0;
  return roundKg(set.weightKg * set.reps);
}

/** Volumen de un entreno: la suma de sus series marcadas. Se suma en centésimas para no arrastrar error. */
export function workoutVolumeKg(sets: readonly SetValues[]): number {
  const cents = sets.reduce((total, set) => total + Math.round(setVolumeKg(set) * 100), 0);
  return cents / 100;
}

/** Las marcas que logra una serie, por tipo. Vacío si no está marcada o no tiene datos útiles. */
export function setMarks(trackingType: TrackingType, set: SetValues): RecordMarks {
  if (!set.completed) return {};
  if (trackingType === 'weight_reps') {
    if (set.weightKg === null || set.reps === null || set.weightKg <= 0 || set.reps <= 0) return {};
    return {
      max_weight: roundKg(set.weightKg),
      est_1rm: estimateOneRepMaxKg(set.weightKg, set.reps),
    };
  }
  if (trackingType === 'reps') {
    if (set.reps === null || set.reps <= 0) return {};
    return { max_reps: set.reps };
  }
  return {};
}

/**
 * Recorre las series de un ejercicio en el orden del entreno. Una serie es PR si supera la marca
 * vigente de algún tipo en ese momento: igualarla no cuenta. Sin marca anterior, la primera serie
 * con datos es PR. Devuelve también la mejor marca nueva de cada tipo, que es lo que se guarda.
 */
export function detectRecords(
  trackingType: TrackingType,
  previous: RecordMarks,
  sets: readonly SetValues[],
): RecordDetection {
  const types = recordTypesByTracking[trackingType];
  const best = new Map<RecordType, { value: number; setIndex: number }>();
  const current: RecordMarks = { ...previous };

  const isPR = sets.map((set, setIndex) => {
    const marks = setMarks(trackingType, set);
    let pr = false;
    for (const type of types) {
      const value = marks[type];
      if (value === undefined) continue;
      const mark = current[type];
      if (mark === undefined || value > mark) {
        current[type] = value;
        best.set(type, { value, setIndex });
        pr = true;
      }
    }
    return pr;
  });

  const records = types.flatMap((type): DetectedRecord[] => {
    const found = best.get(type);
    if (!found) return [];
    return [
      { type, value: found.value, previousValue: previous[type] ?? null, setIndex: found.setIndex },
    ];
  });

  return { isPR, records };
}
