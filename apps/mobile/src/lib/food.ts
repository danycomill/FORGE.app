import {
  dailyGoal,
  emptyDay,
  foodBackupSchema,
  foodDaySchema,
  localDate,
  mealPlans,
  type ActivityEntry,
  type EnergyUnit,
  type Fast,
  type Food,
  type FoodBackup,
  type FoodDay,
  type FoodEntry,
  type Meal,
  type MealPlan,
  type NutritionProfile,
  type Recipe,
  type WeightEntry,
} from '@forge/shared';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';

import { useSession } from './session';
import { uuid } from './workout';

/**
 * Comida (T-32). Todo vive en este teléfono, separado por cuenta: lo que alguien come y pesa no sale
 * de acá. Cada día se guarda aparte, así anotar algo no vuelve a escribir un año entero.
 */

export type FoodPrefs = {
  unit: EnergyUnit;
  plan: MealPlan;
  waterGoalMl: number;
  glassMl: number;
  /** Suma a la meta lo que gastaste entrenando. */
  addBurned: boolean;
  /** Leyó el aviso del ayuno. */
  fastingRead: boolean;
};

const defaultPrefs: FoodPrefs = {
  unit: 'kcal',
  plan: 'standard',
  waterGoalMl: 2000,
  glassMl: 250,
  addBurned: true,
  fastingRead: false,
};

/** Lo último que comiste, con su cantidad: para repetirlo con un toque. */
export type Recent = { food: Food; amount: number };
const MAX_RECENTS = 40;

type FoodData = {
  profile: NutritionProfile | null;
  days: Record<string, FoodDay>;
  own: Food[];
  recipes: Recipe[];
  favorites: Food[];
  recents: Recent[];
  weights: WeightEntry[];
  fast: Fast | null;
  prefs: FoodPrefs;
};

type FoodState = FoodData & { userId: string | null };

const empty: FoodData = {
  profile: null,
  days: {},
  own: [],
  recipes: [],
  favorites: [],
  recents: [],
  weights: [],
  fast: null,
  prefs: defaultPrefs,
};

const storage = createMMKV({ id: 'forge-food' });
type Kept = Exclude<keyof FoodData, 'days'>;
const kept: readonly Kept[] = [
  'profile',
  'own',
  'recipes',
  'favorites',
  'recents',
  'weights',
  'fast',
  'prefs',
];

function read<T>(key: string, fallback: T): T {
  const text = storage.getString(key);
  if (!text) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

function load(userId: string): FoodData {
  const data: FoodData = { ...empty, days: {} };
  for (const key of kept) Object.assign(data, { [key]: read(`${userId}:${key}`, empty[key]) });
  data.prefs = { ...defaultPrefs, ...data.prefs };
  const prefix = `${userId}:day:`;
  for (const key of storage.getAllKeys()) {
    if (!key.startsWith(prefix)) continue;
    // Un día roto se pierde solo: no se lleva a los demás.
    const day = foodDaySchema.safeParse(read<unknown>(key, null));
    if (day.success) data.days[key.slice(prefix.length)] = day.data;
  }
  return data;
}

const stateFor = (userId: string | null): FoodState => ({
  userId,
  ...(userId ? load(userId) : empty),
});

export const useFood = create<FoodState>()(() => stateFor(useSession.getState().user?.id ?? null));

// Otra cuenta en el mismo teléfono ve lo suyo.
useSession.subscribe(({ user }) => {
  const userId = user?.id ?? null;
  if (userId !== useFood.getState().userId) useFood.setState(stateFor(userId));
});

/** Cambia algo y lo guarda. */
function save(change: Partial<Omit<FoodData, 'days'>>): void {
  const { userId } = useFood.getState();
  if (!userId) return;
  for (const [key, value] of Object.entries(change)) {
    storage.set(`${userId}:${key}`, JSON.stringify(value));
  }
  useFood.setState(change);
}

function saveDay(date: string, change: (day: FoodDay) => FoodDay): void {
  const { userId, days, profile } = useFood.getState();
  if (!userId) return;
  const day = change(days[date] ?? emptyDay);
  // La meta queda anotada con el día, pero solo mientras es hoy.
  if (profile && date === today()) day.goalKcal = dailyGoal(profile, date).kcal;
  storage.set(`${userId}:day:${date}`, JSON.stringify(day));
  useFood.setState({ days: { ...days, [date]: day } });
}

export const today = (): string =>
  localDate(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);

const noDay: FoodDay = emptyDay;
export const useFoodDay = (date: string): FoodDay => useFood((s) => s.days[date] ?? noDay);
export const usePrefs = (): FoodPrefs => useFood((s) => s.prefs);
export const setPrefs = (change: Partial<FoodPrefs>): void =>
  save({ prefs: { ...useFood.getState().prefs, ...change } });
export const sharesOf = (prefs: FoodPrefs) => mealPlans[prefs.plan];

// ─── Anotar ─────────────────────────────────────────────────────────────────────

/** Anota comidas y devuelve cómo deshacerlo. */
export function logFood(
  date: string,
  meal: Meal,
  items: readonly { food: Food; amount: number }[],
): () => void {
  const entries: FoodEntry[] = items.map((item) => ({ id: uuid(), meal, ...item }));
  saveDay(date, (day) => ({ ...day, entries: [...day.entries, ...entries] }));
  // Lo que se anotó solo con sus calorías no es un alimento: no vuelve a ofrecerse.
  const recents = items.filter(({ food }) => food.source !== 'quick');
  const isNew = ({ food }: Recent) => !recents.some((recent) => recent.food.id === food.id);
  if (recents.length > 0) {
    save({
      recents: [...recents, ...useFood.getState().recents.filter(isNew)].slice(0, MAX_RECENTS),
    });
  }
  const ids = new Set(entries.map(({ id }) => id));
  return () =>
    saveDay(date, (day) => ({ ...day, entries: day.entries.filter(({ id }) => !ids.has(id)) }));
}

export const editEntry = (
  date: string,
  id: string,
  change: Partial<Pick<FoodEntry, 'amount' | 'meal'>>,
) =>
  saveDay(date, (day) => ({
    ...day,
    entries: day.entries.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)),
  }));

/** Borra una comida y devuelve cómo ponerla de nuevo donde estaba. */
export function removeEntry(date: string, id: string): () => void {
  const before = useFood.getState().days[date]?.entries ?? [];
  const index = before.findIndex((entry) => entry.id === id);
  const entry = before[index];
  saveDay(date, (day) => ({ ...day, entries: day.entries.filter((item) => item.id !== id) }));
  return () => {
    if (!entry) return;
    saveDay(date, (day) => ({ ...day, entries: day.entries.toSpliced(index, 0, entry) }));
  };
}

export const addActivity = (date: string, activity: Omit<ActivityEntry, 'id'>) =>
  saveDay(date, (day) => ({
    ...day,
    activities: [...day.activities, { id: uuid(), ...activity }],
  }));
export const removeActivity = (date: string, id: string) =>
  saveDay(date, (day) => ({
    ...day,
    activities: day.activities.filter((activity) => activity.id !== id),
  }));

export const addWater = (date: string, ml: number) =>
  saveDay(date, (day) => ({ ...day, water: [...day.water, ml] }));
export const undoWater = (date: string) =>
  saveDay(date, (day) => ({ ...day, water: day.water.slice(0, -1) }));

// ─── Tus alimentos ──────────────────────────────────────────────────────────────

const upsert = <T extends { id: string }>(items: readonly T[], item: T): T[] => [
  item,
  ...items.filter(({ id }) => id !== item.id),
];
const without = <T extends { id: string }>(items: readonly T[], id: string): T[] =>
  items.filter((item) => item.id !== id);

export function toggleFavorite(food: Food): void {
  const { favorites } = useFood.getState();
  const isFavorite = favorites.some(({ id }) => id === food.id);
  save({ favorites: isFavorite ? without(favorites, food.id) : upsert(favorites, food) });
}

export const saveOwnFood = (food: Food) => save({ own: upsert(useFood.getState().own, food) });
export const saveRecipe = (recipe: Recipe) =>
  save({ recipes: upsert(useFood.getState().recipes, recipe) });

/** Deja de ofrecerse. Lo que ya se anotó con eso queda igual. */
export function forgetFood(id: string): void {
  const { own, recipes, favorites, recents } = useFood.getState();
  save({
    own: without(own, id),
    recipes: without(recipes, id),
    favorites: without(favorites, id),
    recents: recents.filter(({ food }) => food.id !== id),
  });
}

// ─── Tu meta y tu peso ──────────────────────────────────────────────────────────

export function saveProfile(profile: NutritionProfile): void {
  const { weights } = useFood.getState();
  save({ profile });
  if (weights.at(-1)?.kg !== profile.weightKg) logWeight(today(), profile.weightKg);
}

/** Uno por día. El último cambia la meta y el peso de tu cuenta, que usan los rankings. */
export function logWeight(date: string, kg: number): void {
  const { weights, profile } = useFood.getState();
  const next = [...weights.filter((entry) => entry.date !== date), { date, kg }].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  save({ weights: next });
  if (next.at(-1)?.date === date && profile) save({ profile: { ...profile, weightKg: kg } });
}

export function removeWeight(date: string): void {
  const { weights, profile } = useFood.getState();
  const next = weights.filter((entry) => entry.date !== date);
  const last = next.at(-1);
  save({ weights: next });
  if (last && profile) save({ profile: { ...profile, weightKg: last.kg } });
}

// ─── Ayuno ──────────────────────────────────────────────────────────────────────

export const startFast = (hours: number, startedAt = Date.now()) =>
  save({ fast: { startedAt, hours } });
export const endFast = () => save({ fast: null });

// ─── Respaldo ───────────────────────────────────────────────────────────────────

/** Lo que entra en el portapapeles de Android sin que falle. */
const MAX_BACKUP = 400_000;

/** Todo como texto. Si no entra, van los días más nuevos y se dice desde cuándo. */
export function exportFood(): { text: string; since: string | null } {
  const { profile, days, own, recipes, favorites, weights } = useFood.getState();
  const dates = Object.keys(days).sort();
  const backup = (from: number): string =>
    JSON.stringify({
      forge: 'comida',
      version: 1,
      profile,
      days: Object.fromEntries(dates.slice(from).map((date) => [date, days[date] ?? emptyDay])),
      own,
      recipes,
      favorites,
      weights,
    } satisfies FoodBackup);
  let from = 0;
  let text = backup(from);
  while (text.length > MAX_BACKUP && from < dates.length) {
    from += Math.max(1, Math.ceil((dates.length - from) / 10));
    text = backup(from);
  }
  return { text, since: from > 0 ? (dates[from] ?? null) : null };
}

/** Suma un respaldo a lo que hay: en un día repetido gana el respaldo. `null` si no es uno. */
export function importFood(text: string): number | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = foodBackupSchema.safeParse(raw);
  if (!parsed.success) return null;
  const { profile, days, own, recipes, favorites, weights } = parsed.data;
  const now = useFood.getState();
  const merge = <T extends { id: string }>(mine: readonly T[], theirs: readonly T[]) =>
    theirs.reduce<T[]>((all, item) => upsert(all, item), [...mine]);
  save({
    profile: profile ?? now.profile,
    own: merge(now.own, own),
    recipes: merge(now.recipes, recipes),
    favorites: merge(now.favorites, favorites),
    weights: [
      ...new Map([...now.weights, ...weights].map((entry) => [entry.date, entry])).values(),
    ].sort((a, b) => a.date.localeCompare(b.date)),
  });
  const { userId } = now;
  for (const [date, day] of Object.entries(days)) {
    storage.set(`${userId}:day:${date}`, JSON.stringify(day));
  }
  useFood.setState({ days: { ...now.days, ...days } });
  return Object.keys(days).length;
}

/** Borra todo lo de Comida de esta cuenta en este teléfono. */
export function eraseFood(): void {
  const { userId } = useFood.getState();
  if (!userId) return;
  for (const key of storage.getAllKeys()) {
    if (key.startsWith(`${userId}:`)) storage.remove(key);
  }
  useFood.setState({ ...empty, userId });
}
