import {
  formatKg,
  formatNumber,
  type Equipment,
  type HeatState,
  type MetalLevel,
  type MuscleGroup,
  type RecordType,
} from '@forge/shared';

/** Nombres en español de los grupos musculares del catálogo. */
export const muscleGroupLabels: Record<MuscleGroup, string> = {
  chest: 'Pecho',
  back: 'Espalda',
  shoulders: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearms: 'Antebrazos',
  core: 'Core',
  quads: 'Cuádriceps',
  hamstrings: 'Isquios',
  glutes: 'Glúteos',
  calves: 'Gemelos',
  full_body: 'Cuerpo completo',
  cardio: 'Cardio',
};

export const equipmentLabels: Record<Equipment, string> = {
  barbell: 'Barra',
  dumbbell: 'Mancuernas',
  machine: 'Máquina',
  cable: 'Polea',
  kettlebell: 'Kettlebell',
  bodyweight: 'Peso corporal',
  band: 'Banda',
  other: 'Otro',
};

/** Tipos de récord (docs/05-reglas.md §3). */
export const recordLabels: Record<RecordType, string> = {
  max_weight: 'Peso máximo',
  est_1rm: '1RM estimado',
  max_reps: 'Reps máximas',
  camera_reps: 'Reps con cámara',
};

/** "102,5 kg" o "13 reps". */
export const recordValue = (type: RecordType, value: number): string =>
  type === 'max_reps' || type === 'camera_reps' ? `${formatNumber(value)} reps` : formatKg(value);

/** "1 serie", "4 series". */
export const plural = (count: number, one: string, many: string): string =>
  `${formatNumber(count)} ${count === 1 ? one : many}`;

/** Para seguir una frase: "Hace 2 h" → "hace 2 h". */
export const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

/** Niveles de metal (docs/05-reglas.md §2). */
export const metalLabels: Record<MetalLevel, string> = {
  iron: 'Hierro',
  steel: 'Acero',
  titanium: 'Titanio',
  obsidian: 'Obsidiana',
};

/** "Acero fundido", "Obsidiana fría". */
export function levelLabel(level: MetalLevel, heat: HeatState): string {
  const ending = level === 'obsidian' ? 'a' : 'o';
  const states: Record<HeatState, string> = {
    cold: `frí${ending}`,
    hot: 'caliente',
    molten: `fundid${ending}`,
  };
  return `${metalLabels[level]} ${states[heat]}`;
}

/** `"82,5"` o `"82.5"` → `82.5`. Vacío o inválido → `null`. */
export function parseDecimal(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  if (clean === '') return null;
  const value = Number(clean);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
}

/** Peso corporal escrito a mano: vacío es `null` (sin dato) y lo que no es un número, `NaN`. */
export const parseBodyweight = (text: string): number | null =>
  text.trim() === '' ? null : (parseDecimal(text) ?? Number.NaN);

/** `65` → `"1:05"`, `3725` → `"1:02:05"`. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = String(s % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}
