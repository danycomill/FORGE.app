import { daysBetween } from './calendar';

/** La temporada de Ligas. En el MVP es una sola y fija: no reinicia nada (docs/05-reglas.md §5). */
export const season = { number: 1, name: 'Verano', lastDay: '2027-03-20' } as const;

/** Días que quedan, contando el de hoy. `null` cuando ya terminó. */
export function seasonDaysLeft(today: string, lastDay: string = season.lastDay): number | null {
  const days = daysBetween(today, lastDay) + 1;
  return days > 0 ? days : null;
}
