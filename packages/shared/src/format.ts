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

/**
 * Lee un número escrito por el usuario con coma o punto decimal: `"82,5"` y `"82.5"` → `82.5`.
 * No acepta separador de miles, para que `"1.500"` no se confunda con 1,5. Devuelve `null` si el
 * texto no es un número.
 */
export function parseDecimal(input: string): number | null {
  const normalized = input.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  return Number(normalized);
}

/** Iniciales para un avatar: `"Martina Ríos"` → `"MR"`, `"ana.fit"` → `"A"`. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((word) => word[0] ?? '');
  return letters.join('').toLocaleUpperCase('es');
}
