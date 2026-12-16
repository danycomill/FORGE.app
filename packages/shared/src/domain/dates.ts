/** Fechas en la zona horaria del usuario: el día y la semana empiezan en su hora local. */

function parts(instant: Date, timeZone: string): Map<string, string> {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  return new Map(formatter.formatToParts(instant).map((part) => [part.type, part.value]));
}

/** Día calendario `YYYY-MM-DD` de un instante en una zona horaria IANA. */
export function localDate(instant: Date, timeZone: string): string {
  const p = parts(instant, timeZone);
  return `${p.get('year')}-${p.get('month')}-${p.get('day')}`;
}

/** Hora local, de 0 a 23. */
export function localHour(instant: Date, timeZone: string): number {
  return Number(parts(instant, timeZone).get('hour'));
}

/** Título de un entreno que empieza sin nombre ni rutina: según la hora local. */
export function defaultWorkoutTitle(startedAt: Date, timeZone: string): string {
  const hour = localHour(startedAt, timeZone);
  if (hour >= 5 && hour < 12) return 'Entreno de la mañana';
  if (hour >= 12 && hour < 20) return 'Entreno de la tarde';
  return 'Entreno de la noche';
}
