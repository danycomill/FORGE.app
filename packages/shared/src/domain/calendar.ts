/** Cuentas con días calendario `YYYY-MM-DD`. Comparar dos con `<` respeta el orden. */

const MS_PER_DAY = 86_400_000;

const toMs = (date: string): number => Date.parse(`${date}T00:00:00.000Z`);

export function addDays(date: string, days: number): string {
  return new Date(toMs(date) + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Días de `from` a `to`: 1 si `to` es el día siguiente. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toMs(to) - toMs(from)) / MS_PER_DAY);
}

/** El lunes de la semana de `date`: la semana va de lunes a domingo (docs/05-reglas.md §1). */
export function weekStart(date: string): string {
  const weekday = new Date(toMs(date)).getUTCDay();
  return addDays(date, -((weekday + 6) % 7));
}

/** Número de la semana en el año (ISO 8601): `"2026-11-18"` → 47. */
export function weekNumber(date: string): number {
  // Una semana es del año donde cae su jueves.
  const thursday = addDays(weekStart(date), 3);
  return Math.floor(daysBetween(`${thursday.slice(0, 4)}-01-01`, thursday) / 7) + 1;
}
