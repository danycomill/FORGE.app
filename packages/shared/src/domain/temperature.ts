import { metalLevels, type HeatState, type MetalLevel } from '../contracts/stats';

/** Temperatura y niveles de metal (docs/05-reglas.md §2). */

/** Grados en los que empieza cada nivel. */
export const metalLevelStart: Record<MetalLevel, number> = {
  iron: 0,
  steel: 500,
  titanium: 1500,
  obsidian: 3000,
};

/** Obsidiana no tiene techo: para sus tercios se usa el ancho de Titanio. */
const obsidianWidth = metalLevelStart.obsidian - metalLevelStart.titanium;

export type TemperatureInput = {
  streakDays: number;
  /** Kilos de los últimos 7 días, hoy incluido. */
  volumeKg: number;
  /** Sesiones verificadas de los últimos 7 días, hoy incluido. */
  verifiedSessions: number;
};

export type Temperature = {
  temperature: number;
  level: MetalLevel;
  heat: HeatState;
  nextLevel: MetalLevel | null;
  daysToNextLevel: number | null;
};

/** Cuánto del nivel lleva, de 0 a 1: lo que llena el anillo de Forja. */
export function levelProgress(temperature: number, level: MetalLevel): number {
  const nextLevel = metalLevels[metalLevels.indexOf(level) + 1];
  const start = metalLevelStart[level];
  const width = nextLevel ? metalLevelStart[nextLevel] - start : obsidianWidth;
  return Math.min(1, Math.max(0, (temperature - start) / width));
}

export function computeTemperature(input: TemperatureInput): Temperature {
  const weekDegrees = input.volumeKg / 100 + 20 * input.verifiedSessions;
  const temperature = Math.round(10 * input.streakDays + weekDegrees);

  const index = metalLevels.findLastIndex((metal) => temperature >= metalLevelStart[metal]);
  const level = metalLevels[index] ?? 'iron';
  const nextLevel = metalLevels[index + 1] ?? null;

  const progress = levelProgress(temperature, level);
  const heat: HeatState = progress < 1 / 3 ? 'cold' : progress < 2 / 3 ? 'hot' : 'molten';

  // Promedio diario: los grados que sumaron los últimos 7 días, racha incluida, repartidos en 7.
  const dailyAverage = (10 * Math.min(input.streakDays, 7) + weekDegrees) / 7;
  const daysToNextLevel =
    nextLevel && dailyAverage > 0
      ? Math.ceil((metalLevelStart[nextLevel] - temperature) / dailyAverage)
      : null;

  return { temperature, level, heat, nextLevel, daysToNextLevel };
}
