import type { CalendarDay } from '../contracts/stats';
import { addDays, weekStart } from './calendar';

/** Intensidad de una celda del calendario del perfil: 0 sin entrenar, 1 a 4 de menos a más. */
export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export type YearHeatmap = {
  /**
   * Columnas de lunes a domingo, de la más vieja a la de hoy. Los días de esta semana que todavía
   * no llegaron van en 0, como uno sin entrenar.
   */
  weeks: HeatLevel[][];
  /** El lunes de la primera columna. */
  from: string;
  to: string;
};

/**
 * Nivel de cada día entrenado: su volumen ÷ el mayor del calendario, por cuartos. Un día entrenado
 * sin volumen es 1 (docs/05-reglas.md §2).
 */
export function heatLevels(calendar: readonly CalendarDay[]): Map<string, HeatLevel> {
  const trained = calendar.filter((day) => day.state === 'trained');
  const max = Math.max(0, ...trained.map((day) => day.volumeKg));
  return new Map(
    trained.map((day) => {
      const share = max > 0 ? day.volumeKg / max : 0;
      return [day.date, Math.min(4, Math.max(1, Math.ceil(share * 4))) as HeatLevel];
    }),
  );
}

/** Las últimas `weeks` semanas hasta `today`, listas para la grilla. */
export function yearHeatmap(
  calendar: readonly CalendarDay[],
  today: string,
  weeks: number,
): YearHeatmap {
  const levels = heatLevels(calendar);
  const from = addDays(weekStart(today), -7 * (Math.max(1, weeks) - 1));
  return {
    weeks: Array.from({ length: Math.max(1, weeks) }, (_, week) =>
      Array.from({ length: 7 }, (_, weekday) => levels.get(addDays(from, week * 7 + weekday)) ?? 0),
    ),
    from,
    to: today,
  };
}

/** Entrenos terminados en el año de `today` ("312 entrenos en 2026"). */
export function workoutsInYear(calendar: readonly CalendarDay[], today: string): number {
  const year = today.slice(0, 4);
  return calendar
    .filter((day) => day.date.startsWith(year) && day.date <= today)
    .reduce((total, day) => total + day.sessions, 0);
}

export type WeekVolume = { from: string; to: string; volumeKg: number; sessions: number };

/** Kilos y entrenos de cada una de las últimas `weeks` semanas, de lunes a domingo; la última es esta. */
export function weeklyVolumes(
  calendar: readonly CalendarDay[],
  today: string,
  weeks: number,
): WeekVolume[] {
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, week) => {
    const from = addDays(first, week * 7);
    const to = addDays(from, 6);
    const days = calendar.filter((day) => day.date >= from && day.date <= to && day.date <= today);
    return {
      from,
      to,
      volumeKg: days.reduce((total, day) => total + day.volumeKg, 0),
      sessions: days.reduce((total, day) => total + day.sessions, 0),
    };
  });
}

export type PacePoint = {
  date: string;
  /** Kilos de los 7 días que terminan en esa fecha. */
  loadKg: number;
  trained: boolean;
};

export type Pace = {
  points: PacePoint[];
  /** Entre qué kilos te mueves casi siempre. `null` si todavía no hay cuatro semanas de historia. */
  usual: { lowKg: number; highKg: number } | null;
  /** Dónde estás hoy respecto de eso. */
  state: 'below' | 'within' | 'above' | null;
};

const PACE_WINDOW = 7;
const PACE_HISTORY = 84;
const PACE_MIN_DAYS = 28;

/** Tu carga de los últimos `days` días, comparada con la mitad central de tus últimas 12 semanas. */
export function trainingPace(calendar: readonly CalendarDay[], today: string, days: number): Pace {
  const byDate = new Map(calendar.map((day) => [day.date, day]));
  const volumeOn = (ago: number) => byDate.get(addDays(today, -ago))?.volumeKg ?? 0;
  const loadAt = (ago: number) =>
    Array.from({ length: PACE_WINDOW }, (_, i) => volumeOn(ago + i)).reduce((a, b) => a + b, 0);
  const points = Array.from({ length: days }, (_, i): PacePoint => {
    const ago = days - 1 - i;
    const date = addDays(today, -ago);
    return { date, loadKg: loadAt(ago), trained: byDate.get(date)?.state === 'trained' };
  });

  const first = calendar
    .filter((day) => day.volumeKg > 0)
    .reduce<string | null>((min, { date }) => (min === null || date < min ? date : min), null);
  // La historia arranca cuando la primera ventana ya está completa.
  const history = Array.from({ length: PACE_HISTORY }, (_, ago) => ago).filter(
    (ago) => first !== null && addDays(today, -ago - PACE_WINDOW + 1) >= first,
  );
  if (history.length < PACE_MIN_DAYS) return { points, usual: null, state: null };

  const loads = history.map(loadAt).sort((a, b) => a - b);
  const quantile = (share: number) => loads[Math.round((loads.length - 1) * share)] ?? 0;
  const usual = { lowKg: quantile(0.25), highKg: quantile(0.75) };
  const now = points.at(-1)?.loadKg ?? 0;
  const state = now < usual.lowKg ? 'below' : now > usual.highKg ? 'above' : 'within';
  return { points, usual, state };
}
