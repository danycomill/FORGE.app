import {
  localDate,
  offFood,
  offFoods,
  offLookupSchema,
  offSearchSchema,
  recipeFood,
  runKcal,
  workoutKcal,
  type Food,
} from '@forge/shared';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useFood } from './food';
import { basicFoods } from './foods-basic';
import { useSession } from './session';
import { useRuns } from './territory';
import { useUserWorkouts } from './users';

/** Buscar qué comiste (T-32): primero lo tuyo y la lista básica, que no usan señal. */

const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Cada palabra tiene que empezar alguna del nombre. Va antes lo que ya comes, y lo que empieza igual. */
function match(foods: readonly Food[], text: string, usual: ReadonlySet<string>): Food[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  const score = (food: Food): number => {
    const name = plain(`${food.name} ${food.brand ?? ''}`);
    const parts = name.split(/[\s,()]+/);
    if (!words.every((word) => parts.some((part) => part.startsWith(word)))) return -1;
    return (usual.has(food.id) ? 2 : 0) + (name.startsWith(words[0] ?? '') ? 1 : 0);
  };
  return foods
    .map((food) => ({ food, points: score(food) }))
    .filter(({ points }) => points >= 0)
    .sort((a, b) => b.points - a.points || a.food.name.length - b.food.name.length)
    .map(({ food }) => food);
}

/** Lo que coincide sin salir del teléfono. */
export function useLocalFoods(text: string): Food[] {
  const own = useFood((s) => s.own);
  const recipes = useFood((s) => s.recipes);
  const favorites = useFood((s) => s.favorites);
  const recents = useFood((s) => s.recents);
  return useMemo(() => {
    if (text.trim() === '') return [];
    const mine = [...own, ...recipes.map(recipeFood), ...favorites];
    const all = new Map([...mine, ...basicFoods].map((food) => [food.id, food]));
    const usual = new Set([...favorites, ...recents.map(({ food }) => food)].map(({ id }) => id));
    return match([...all.values()], text, usual).slice(0, 25);
  }, [text, own, recipes, favorites, recents]);
}

async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  // Un código que no existe contesta 404 con su cuerpo: no es una falla.
  if (!response.ok && response.status !== 404) {
    throw new Error(
      response.status === 429
        ? 'Hiciste muchas búsquedas seguidas. Espera un minuto.'
        : 'Open Food Facts no responde. Prueba de nuevo en un rato.',
    );
  }
  return response.json();
}

const FIELDS = 'code,product_name,brands,nutriments,serving_quantity,serving_size,image_small_url';
const DAY = 86_400_000;

export const isBarcode = (text: string): boolean => /^\d{8,14}$/.test(text.trim());

/** Productos envasados: por nombre o por el número del código de barras. */
export function useProducts(text: string) {
  const query = text.trim();
  const code = isBarcode(query);
  return useQuery({
    queryKey: ['off', plain(query)],
    enabled: query.length >= 3,
    // Un producto no cambia de un día al otro, y ellos piden no repetir búsquedas.
    staleTime: DAY,
    retry: false,
    queryFn: async ({ signal }): Promise<Food[]> => {
      if (code) {
        const url = `https://world.openfoodfacts.org/api/v2/product/${query}?fields=${FIELDS}`;
        const { product } = offLookupSchema.parse(await getJson(url, signal));
        const food = offFood(product);
        return food ? [food] : [];
      }
      const params = new URLSearchParams({
        q: query,
        langs: 'es',
        page_size: '30',
        fields: FIELDS,
      });
      const url = `https://search.openfoodfacts.org/search?${params.toString()}`;
      return offFoods(offSearchSchema.parse(await getJson(url, signal)).hits);
    },
  });
}

export type Burned = { id: string; name: string; kcal: number; minutes: number; href: string };

/** Lo que gastaste ese día en Forge: entrenos y carreras, sin anotar nada. */
export function useBurned(date: string): Burned[] {
  const userId = useSession((s) => s.user?.id) ?? '';
  const accountKg = useSession((s) => s.user?.bodyweightKg);
  const profileKg = useFood((s) => s.profile?.weightKg);
  const workouts = useUserWorkouts(userId).data;
  const runs = useRuns().data;
  const kg = profileKg ?? accountKg;
  return useMemo(() => {
    if (!kg) return [];
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    const trained = (workouts?.pages.flatMap((page) => page.items) ?? []).flatMap(
      ({ id, title, startedAt, durationSec }) =>
        durationSec && localDate(new Date(startedAt), timeZone) === date
          ? [
              {
                id,
                name: title,
                kcal: workoutKcal(kg, durationSec),
                minutes: Math.round(durationSec / 60),
                href: `/compartir/${id}`,
              },
            ]
          : [],
    );
    const ran = (runs ?? [])
      .filter((run) => run.date === date && run.counts)
      .map(({ id, distanceM, durationSec }) => ({
        id,
        name: 'Carrera',
        kcal: runKcal(kg, distanceM),
        minutes: Math.round(durationSec / 60),
        href: '/carreras',
      }));
    return [...trained, ...ran].filter(({ kcal }) => kcal > 0);
  }, [workouts, runs, kg, date]);
}
