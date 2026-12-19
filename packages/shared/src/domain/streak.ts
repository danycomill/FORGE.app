import { addDays, daysBetween, weekStart } from './calendar';

/**
 * Racha y escudos (docs/05-reglas.md §1). Función pura: la API la usa para guardar la racha y la
 * app puede usarla para previsualizarla.
 */

export const initialShields = 1;
export const maxShields = 3;
export const trainedDaysPerShield = 10;

export type StreakState = {
  /** Primer día de la racha actual. `null` si no hay racha. */
  startedOn: string | null;
  /** Último día ya evaluado: de ahí para atrás no se vuelve a calcular. */
  evaluatedOn: string | null;
  longest: number;
  shields: number;
};

export const initialStreak: StreakState = {
  startedOn: null,
  evaluatedOn: null,
  longest: 0,
  shields: initialShields,
};

export type StreakInput = {
  state: StreakState;
  /** Todos los días entrenados del usuario, en cualquier orden y sin repetir. */
  trainedDays: readonly string[];
  /** Días ya congelados: si la semana tiene uno, no gasta otro escudo. */
  frozenDays: readonly string[];
  weeklyGoal: number;
  /** Hoy en la zona horaria del usuario. */
  today: string;
  /**
   * Último día que ya no puede cambiar. Por defecto, ayer. Va antes si hay un entreno en curso que
   * empezó ayer: al terminar puede contar para ese día.
   */
  closedThrough?: string;
};

export type StreakEvaluation = {
  state: StreakState;
  /** Días sin entrenar que hay que pintar de hielo o marcar como el corte de la racha. */
  changes: { date: string; state: 'frozen' | 'broken' }[];
};

/** Días corridos de la racha. Hoy suma recién cuando entrena o cuando el día termina. */
export function streakDays(state: StreakState): number {
  if (state.startedOn === null || state.evaluatedOn === null) return 0;
  return Math.max(0, daysBetween(state.startedOn, state.evaluatedOn) + 1);
}

/**
 * Avanza la racha día por día desde el último evaluado. Evaluar dos veces el mismo día da lo mismo.
 * Un día entrenado se evalúa en el momento; uno sin entrenar, recién cuando termina.
 */
export function evaluateStreak(input: StreakInput): StreakEvaluation {
  const { weeklyGoal, today } = input;
  const yesterday = addDays(today, -1);
  const closedThrough =
    input.closedThrough !== undefined && input.closedThrough < yesterday
      ? input.closedThrough
      : yesterday;

  const sorted = [...input.trainedDays].sort();
  const trained = new Set(sorted);
  const frozen = new Set(input.frozenDays);
  const changes: StreakEvaluation['changes'] = [];
  let { startedOn, evaluatedOn, longest, shields } = input.state;

  // Hoy ya se evaluó como un día sin racha y después entrenó. Pasa al viajar al oeste: el mismo
  // día calendario vuelve a empezar.
  if (startedOn === null && evaluatedOn !== null && evaluatedOn >= today && trained.has(today)) {
    startedOn = today;
    longest = Math.max(longest, daysBetween(startedOn, evaluatedOn) + 1);
  }

  let day = evaluatedOn === null ? sorted[0] : addDays(evaluatedOn, 1);
  if (day === undefined) return { state: { ...input.state }, changes };
  let trainedCount = sorted.filter((date) => date < day!).length;

  for (; day <= today; day = addDays(day, 1)) {
    if (trained.has(day)) {
      startedOn ??= day;
      trainedCount += 1;
      if (trainedCount % trainedDaysPerShield === 0) shields = Math.min(maxShields, shields + 1);
    } else if (day > closedThrough) {
      break;
    } else if (startedOn !== null) {
      const monday = weekStart(day);
      const sunday = addDays(monday, 6);
      const from: string = startedOn > monday ? startedOn : monday;
      const week: string[] = [];
      for (let d = from; d <= day; d = addDays(d, 1)) week.push(d);

      if (week.some((d) => frozen.has(d))) {
        frozen.add(day);
        changes.push({ date: day, state: 'frozen' });
      } else {
        // Si la racha empezó con la semana avanzada y la meta ya no entraba, esa semana no se exige.
        const goalFits = daysBetween(from, sunday) + 1 >= weeklyGoal;
        const reachable = week.filter((d) => trained.has(d)).length + daysBetween(day, sunday);
        if (goalFits && reachable < weeklyGoal) {
          if (shields > 0) {
            shields -= 1;
            for (const d of week) {
              if (trained.has(d)) continue;
              frozen.add(d);
              changes.push({ date: d, state: 'frozen' });
            }
          } else {
            startedOn = null;
            changes.push({ date: day, state: 'broken' });
          }
        }
      }
    }
    evaluatedOn = day;
    if (startedOn !== null) longest = Math.max(longest, daysBetween(startedOn, day) + 1);
  }

  return { state: { startedOn, evaluatedOn, longest, shields }, changes };
}
