/**
 * Formato es-AR, único para toda la app (docs/16 §10): miles con punto y decimales con coma.
 * Se arma a mano y no con `Intl` para dar el mismo resultado en Hermes, Node y cualquier ICU.
 */

/** `8420` → `"8.420"`, `82.5` → `"82,5"`. `decimals` fija la cantidad máxima de decimales. */
export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '–';
  const factor = 10 ** decimals;
  const rounded = Math.round(Math.abs(value) * factor) / factor;
  const [intPart = '0', decPart] = rounded.toFixed(decimals).split('.');
  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const trimmedDecimals = decPart?.replace(/0+$/, '');
  const sign = value < 0 && rounded !== 0 ? '-' : '';
  return `${sign}${withThousands}${trimmedDecimals ? `,${trimmedDecimals}` : ''}`;
}

/** `82.5` → `"82,5 kg"`. Kilos con hasta 2 decimales. */
export function formatKg(value: number): string {
  return `${formatNumber(value, 2)} kg`;
}

/** Una distancia aproximada: `40` → `"100 m"`, `640` → `"600 m"`, `1240` → `"1,2 km"`. */
export function formatDistance(metres: number): string {
  const rounded = Math.max(100, Math.round(metres / 100) * 100);
  return rounded < 1000
    ? `${rounded} m`
    : `${formatNumber(metres / 1000, metres < 10_000 ? 1 : 0)} km`;
}

const weekdays = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const months = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ');

/** El día en la hora local: `"viernes 27 nov"`. */
export function formatDay(date: Date): string {
  return `${weekdays[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
}

/** El mes de un día calendario: `"2026-06-15"` → `"jun"`. */
export function formatMonth(date: string): string {
  return months[Number(date.slice(5, 7)) - 1] ?? '';
}

const dayNumber = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

/** Cuándo pasó algo, en la hora local: `"Hoy"`, `"Ayer"`, `"Mié 25 nov"` o `"Vie 28 nov 2025"`. */
export function formatPastDay(date: Date, now: Date): string {
  const days = dayNumber(now) - dayNumber(date);
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Ayer';
  const weekday = weekdays[date.getDay()]?.slice(0, 3) ?? '';
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getDate()} ${months[date.getMonth()]}${year}`;
}

/** Hace cuánto pasó algo: `"Ahora"`, `"Hace 5 min"`, `"Hace 3 h"` y, desde las 24 horas, el día. */
export function formatAgo(date: Date, now: Date): string {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  // Con el reloj del teléfono atrasado, algo recién hecho queda en el futuro: también es "Ahora".
  if (minutes < 1) return 'Ahora';
  if (minutes < 60) return `Hace ${minutes} min`;
  if (minutes < 24 * 60) return `Hace ${Math.floor(minutes / 60)} h`;
  return formatPastDay(date, now);
}

/** Cuánto duró: `2892` → `"48 min"`, `3900` → `"1 h 5 min"`. Menos de un minuto cuenta como uno. */
export function formatDuration(seconds: number): string {
  const total = Math.max(1, Math.floor(seconds / 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

/** Lo que duró una serie: `45` → `"45 s"`, `90` → `"1:30 min"`, `1800` → `"30 min"`. */
export function formatSetTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const rest = total % 60;
  if (total < 60) return `${total} s`;
  if (rest === 0 || total >= 3600) return formatDuration(total);
  return `${Math.floor(total / 60)}:${String(rest).padStart(2, '0')} min`;
}

/** Iniciales para un avatar: `"Martina Ríos"` → `"MR"`, `"ana.fit"` → `"A"`. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((word) => word[0] ?? '');
  return letters.join('').toLocaleUpperCase('es');
}
