import type { Equipment, HeatState, MetalLevel, MuscleGroup } from '@forge/shared';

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
