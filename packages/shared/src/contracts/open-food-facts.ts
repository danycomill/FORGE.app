import { z } from 'zod';
import type { Food, Nutrition } from '../domain/nutrition';

/**
 * Open Food Facts: productos envasados, cargados por la gente (licencia ODbL). Los datos vienen
 * incompletos seguido: lo que no se puede usar se descarta en lugar de mostrarse en cero.
 */

/** Un número, escrito como sea. Vacío o `null` es que falta: `Number(null)` daría cero. */
const amount = z
  .preprocess(
    (value) => (typeof value === 'string' && value.trim() !== '' ? Number(value) : value),
    z.number().nonnegative().finite().optional(),
  )
  .catch(undefined);
const text = z.string().optional().catch(undefined);

const offProductSchema = z.object({
  code: z.coerce.string(),
  product_name: text,
  brands: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .catch(undefined),
  serving_quantity: amount,
  serving_size: text,
  image_small_url: text,
  nutriments: z.record(z.string(), z.unknown()).optional().catch(undefined),
});
export type OffProduct = z.infer<typeof offProductSchema>;

export const offSearchSchema = z.object({ hits: z.array(z.unknown()) });
export const offLookupSchema = z.object({ product: z.unknown().optional() });

const KJ = 4.184;

/** Un producto como alimento de Forge. `null` si no tiene nombre, calorías o macros creíbles. */
export function offFood(raw: unknown): Food | null {
  const parsed = offProductSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { code, product_name, brands, serving_quantity, serving_size, image_small_url } =
    parsed.data;
  const n = parsed.data.nutriments ?? {};
  const per = (key: string) => amount.parse(n[`${key}_100g`]);
  const kj = per('energy-kj');
  const kcal = per('energy-kcal') ?? (kj === undefined ? undefined : kj / KJ);
  const name = product_name?.trim();
  const protein = per('proteins');
  const carbs = per('carbohydrates');
  const fat = per('fat');
  if (!name || kcal === undefined) return null;
  if (protein === undefined || carbs === undefined || fat === undefined) return null;
  // El aceite, que es pura grasa, no pasa de 900: más que eso es un error de carga.
  if (kcal > 902 || protein + carbs + fat > 105) return null;

  const per100: Nutrition = { kcal, protein, carbs, fat };
  const add = (key: keyof Nutrition, value: number | undefined, times = 1) => {
    if (value !== undefined) per100[key] = value * times;
  };
  add('satFat', per('saturated-fat'));
  add('sugars', per('sugars'));
  add('fiber', per('fiber'));
  // En la base los minerales van en gramos.
  add('sodium', per('sodium'), 1000);
  add('calcium', per('calcium'), 1000);
  add('iron', per('iron'), 1000);
  add('potassium', per('potassium'), 1000);
  add('magnesium', per('magnesium'), 1000);
  add('vitD', per('vitamin-d'), 1_000_000);
  add('vitB12', per('vitamin-b12'), 1_000_000);

  const brand = (Array.isArray(brands) ? brands[0] : brands?.split(',')[0])
    ?.replace(/^\w\w:/, '')
    .trim();
  const isDrink = /\d\s*(ml|cl|l)\b/i.test(serving_size ?? '');
  return {
    id: `off:${code}`,
    source: 'off',
    name,
    ...(brand && { brand }),
    unit: isDrink ? 'ml' : 'g',
    per100,
    ...(serving_quantity && serving_quantity <= 2000
      ? { serving: { label: '1 porción', amount: serving_quantity } }
      : {}),
    barcode: code,
    ...(image_small_url?.startsWith('https://') && { imageUrl: image_small_url }),
  };
}

/** Los que sirven, sin repetir el mismo producto con el mismo nombre y marca. */
export function offFoods(hits: readonly unknown[]): Food[] {
  const seen = new Set<string>();
  return hits.flatMap((hit) => {
    const food = offFood(hit);
    if (!food) return [];
    const key = `${food.name}|${food.brand ?? ''}|${Math.round(food.per100.kcal)}`.toLowerCase();
    if (seen.has(key)) return [];
    seen.add(key);
    return [food];
  });
}
