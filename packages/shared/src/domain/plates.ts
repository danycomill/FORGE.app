/** Lo que pesa la barra olímpica, sin discos. */
export const barKg = 20;

/** Discos de un gimnasio, del más pesado al más liviano. */
export const plateSizes = [25, 20, 15, 10, 5, 2.5, 1.25] as const;

export type PlateKg = (typeof plateSizes)[number];

/**
 * Los discos que van de cada lado para llegar a un peso, del más pesado (adentro) al más liviano.
 * `null` si no se puede armar justo: menos que la barra, o un resto más chico que el disco más chico.
 */
export function platesPerSide(weightKg: number): PlateKg[] | null {
  let left = Math.round(((weightKg - barKg) / 2) * 100);
  if (left < 0) return null;
  const plates: PlateKg[] = [];
  for (const plate of plateSizes) {
    while (left >= plate * 100) {
      plates.push(plate);
      left -= plate * 100;
    }
  }
  return left === 0 ? plates : null;
}
