import { addDays, daysBetween } from './calendar';

/**
 * Comida (T-32): cuánta energía necesitas, qué comiste y cómo vas. Son cuentas puras: el registro
 * vive en el teléfono. Las fórmulas son del Institute of Medicine (2005) y los gastos, del
 * Compendium of Physical Activities (2024).
 */

// ─── Nutrientes ─────────────────────────────────────────────────────────────────

export const nutrients = [
  'kcal',
  'protein',
  'carbs',
  'fat',
  'satFat',
  'sugars',
  'fiber',
  'sodium',
  'calcium',
  'iron',
  'potassium',
  'magnesium',
  'vitD',
  'vitB12',
] as const;
export type Nutrient = (typeof nutrients)[number];

/**
 * Lo que trae una cantidad de comida. Calorías y macros están siempre; el resto falta cuando la
 * fuente no lo dice, y faltar no es cero. En gramos, salvo sodio, calcio, hierro, potasio y magnesio
 * (mg) y las vitaminas (µg).
 */
export type Nutrition = Record<'kcal' | 'protein' | 'carbs' | 'fat', number> &
  Partial<Record<Nutrient, number>>;

export const noNutrition: Nutrition = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

export function scaleNutrition(per100: Nutrition, amount: number): Nutrition {
  const scaled: Nutrition = { ...noNutrition };
  for (const key of nutrients) {
    const value = per100[key];
    if (value !== undefined) scaled[key] = (value * amount) / 100;
  }
  return scaled;
}

/** La suma. Un nutriente está si al menos una de las comidas lo dice. */
export function sumNutrition(items: readonly Nutrition[]): Nutrition {
  const total: Nutrition = { ...noNutrition };
  for (const item of items) {
    for (const key of nutrients) {
      const value = item[key];
      if (value !== undefined) total[key] = (total[key] ?? 0) + value;
    }
  }
  return total;
}

const KCAL_PER_GRAM = { carbs: 4, protein: 4, fat: 9 } as const;
export type Macro = keyof typeof KCAL_PER_GRAM;
export const macros = ['protein', 'carbs', 'fat'] as const satisfies readonly Macro[];

/** Las calorías que suman los macros: para completar una comida propia. */
export const kcalFromMacros = (n: Pick<Nutrition, Macro>): number =>
  macros.reduce((total, macro) => total + n[macro] * KCAL_PER_GRAM[macro], 0);

const KJ = 4.184;
export type EnergyUnit = 'kcal' | 'kJ';
export const energyIn = (kcal: number, unit: EnergyUnit): number =>
  Math.round(unit === 'kJ' ? kcal * KJ : kcal);
export const kcalFrom = (value: number, unit: EnergyUnit): number =>
  unit === 'kJ' ? value / KJ : value;

// ─── Alimentos ──────────────────────────────────────────────────────────────────

/** De dónde sale: la lista básica (USDA), Open Food Facts, algo tuyo, una receta o solo calorías. */
export type FoodSource = 'basic' | 'off' | 'own' | 'recipe' | 'quick';

/** Qué es, para reconocerlo de un vistazo en una lista. */
export const foodKinds = [
  'fruit',
  'vegetable',
  'meat',
  'fish',
  'egg',
  'dairy',
  'grain',
  'legume',
  'nut',
  'oil',
  'sweet',
  'drink',
  'other',
] as const;
export type FoodKind = (typeof foodKinds)[number];

export type Food = {
  id: string;
  source: FoodSource;
  kind?: FoodKind;
  imageUrl?: string;
  name: string;
  brand?: string;
  unit: 'g' | 'ml';
  per100: Nutrition;
  /** "1 unidad", "1 taza". */
  serving?: { label: string; amount: number };
  barcode?: string;
};

export type Ingredient = { food: Food; amount: number };

export type Recipe = {
  id: string;
  name: string;
  /** En cuántas porciones se reparte. */
  portions: number;
  items: Ingredient[];
};

/** Una receta se come como cualquier alimento: por gramos o por porción. */
export function recipeFood({ id, name, portions, items }: Recipe): Food {
  const weight = items.reduce((total, { amount }) => total + amount, 0);
  const total = sumNutrition(items.map(({ food, amount }) => scaleNutrition(food.per100, amount)));
  return {
    id,
    source: 'recipe',
    name,
    unit: 'g',
    per100: weight > 0 ? scaleNutrition(total, 10_000 / weight) : { ...noNutrition },
    serving: {
      label: '1 porción',
      amount: Math.max(1, Math.round(weight / Math.max(1, portions))),
    },
  };
}

// ─── Tu meta ────────────────────────────────────────────────────────────────────

export type Sex = 'female' | 'male' | 'other';
/** Lo que te mueves sin contar los entrenos: esos se suman aparte. */
export const activityLevels = ['sedentary', 'low', 'active', 'very'] as const;
export type ActivityLevel = (typeof activityLevels)[number];
export type WeightGoal = 'lose' | 'keep' | 'gain';

export type MacroSplit = Record<Macro, number>;
/** En porcentaje de las calorías. Algo más de proteína que lo habitual: es gente que entrena. */
export const defaultSplit: MacroSplit = { protein: 25, carbs: 45, fat: 30 };

export type NutritionProfile = {
  sex: Sex;
  /** `YYYY-MM-DD`. */
  birthDate: string;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: WeightGoal;
  /** Kilos por semana, siempre positivo. */
  weeklyKg: number;
  targetKg: number | null;
  /** Corrección a mano, en kcal: para quien ya sabe que la fórmula le queda corta o larga. */
  adjustKcal: number;
  split: MacroSplit;
};

export const weeklyRates: Record<Exclude<WeightGoal, 'keep'>, readonly number[]> = {
  lose: [0.25, 0.5, 0.75],
  gain: [0.25, 0.5],
};

/** Los años cumplidos en un día. */
export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

const PA = {
  adult: { male: [1, 1.12, 1.27, 1.54], female: [1, 1.14, 1.27, 1.45] },
  teen: { male: [1, 1.13, 1.26, 1.42], female: [1, 1.16, 1.31, 1.56] },
} as const;

type Body = Pick<NutritionProfile, 'sex' | 'heightCm' | 'weightKg' | 'activity'>;

/** Energía por día para mantener el peso (IOM 2005). Sin sexo binario va el promedio de las dos. */
export function maintenanceKcal({ sex, heightCm, weightKg, activity }: Body, age: number): number {
  const m = heightCm / 100;
  const level = activityLevels.indexOf(activity);
  const teen = age < 19;
  const pa = (who: 'male' | 'female') => PA[teen ? 'teen' : 'adult'][who][level] ?? 1;
  const male = teen
    ? 88.5 - 61.9 * age + pa('male') * (26.7 * weightKg + 903 * m) + 25
    : 864 - 9.72 * age + pa('male') * (14.2 * weightKg + 503 * m);
  const female = teen
    ? 135.3 - 30.8 * age + pa('female') * (10 * weightKg + 934 * m) + 25
    : 387 - 7.31 * age + pa('female') * (10.9 * weightKg + 660.7 * m);
  if (sex === 'male') return male;
  return sex === 'female' ? female : (male + female) / 2;
}

/** Lo que guarda un kilo de peso. Repartido en la semana, 0,5 kg son unas 550 kcal por día. */
const KCAL_PER_KG = 7700;
/** Debajo de esto no se propone una meta: sin seguimiento médico no es seguro. */
const FLOOR: Record<Sex, number> = { female: 1200, male: 1500, other: 1350 };
export const ADULT_AGE = 18;
export const MIN_BMI = 18.5;

export const bmi = (weightKg: number, heightCm: number): number => weightKg / (heightCm / 100) ** 2;
/** El peso más bajo que se puede poner como objetivo. */
export const minTargetKg = (heightCm: number): number =>
  Math.ceil(MIN_BMI * (heightCm / 100) ** 2 * 10) / 10;

export type DailyGoal = {
  kcal: number;
  /** En gramos. */
  macros: Record<Macro, number>;
  maintenance: number;
  /** La cuenta daba menos que el mínimo y se dejó ahí. */
  floored: boolean;
};

/** Se puede bajar de peso con la app: mayor de edad y con un peso que lo permite. */
export const canLose = (profile: Pick<NutritionProfile, 'heightCm' | 'weightKg'>, age: number) =>
  age >= ADULT_AGE && bmi(profile.weightKg, profile.heightCm) > MIN_BMI;

export function dailyGoal(profile: NutritionProfile, today: string): DailyGoal {
  const age = ageOn(profile.birthDate, today);
  const maintenance = Math.round(maintenanceKcal(profile, age));
  const goal = profile.goal === 'lose' && !canLose(profile, age) ? 'keep' : profile.goal;
  const change = goal === 'keep' ? 0 : (profile.weeklyKg * KCAL_PER_KG) / 7;
  const wanted = maintenance + (goal === 'lose' ? -change : change) + profile.adjustKcal;
  // Quien mantiene con menos que el mínimo no necesita comer más por eso.
  const floor = age < ADULT_AGE ? maintenance : Math.min(FLOOR[profile.sex], maintenance);
  const kcal = Math.round(Math.max(wanted, floor) / 10) * 10;
  return { kcal, macros: macroGoals(kcal, profile.split), maintenance, floored: wanted < floor };
}

export function macroGoals(kcal: number, split: MacroSplit): Record<Macro, number> {
  const grams = (macro: Macro) => Math.round((kcal * split[macro]) / 100 / KCAL_PER_GRAM[macro]);
  return { protein: grams('protein'), carbs: grams('carbs'), fat: grams('fat') };
}

/** Las semanas que faltan al ritmo elegido. `null` si no hay objetivo o ya está. */
export function weeksToTarget({
  goal,
  weightKg,
  targetKg,
  weeklyKg,
}: Pick<NutritionProfile, 'goal' | 'weightKg' | 'targetKg' | 'weeklyKg'>): number | null {
  if (goal === 'keep' || targetKg === null || weeklyKg <= 0) return null;
  const left = goal === 'lose' ? weightKg - targetKg : targetKg - weightKg;
  return left > 0 ? Math.ceil(left / weeklyKg) : null;
}

// ─── Referencias ────────────────────────────────────────────────────────────────

export type Reference = {
  amount: number;
  /** Es un tope, no algo para alcanzar. */ limit: boolean;
};

/** Cuánto se recomienda por día (IOM/NASEM; la grasa saturada, OMS). El azúcar total no tiene. */
export function referenceIntake(
  nutrient: Nutrient,
  { sex, age, kcal }: { sex: Sex; age: number; kcal: number },
): Reference | null {
  const by = (male: number, female: number) =>
    sex === 'male' ? male : sex === 'female' ? female : (male + female) / 2;
  const reach = (amount: number): Reference => ({ amount, limit: false });
  const teen = age < 19;
  switch (nutrient) {
    case 'fiber':
      return reach(teen ? by(38, 26) : age <= 50 ? by(38, 25) : by(30, 21));
    case 'satFat':
      return { amount: Math.round((kcal * 0.1) / 9), limit: true };
    case 'sodium':
      return { amount: 2300, limit: true };
    case 'calcium':
      return reach(teen ? 1300 : age <= 50 ? 1000 : age <= 70 ? by(1000, 1200) : 1200);
    case 'iron':
      return reach(teen ? by(11, 15) : age <= 50 ? by(8, 18) : 8);
    case 'potassium':
      return reach(teen ? by(3000, 2300) : by(3400, 2600));
    case 'magnesium':
      return reach(teen ? by(410, 360) : age <= 30 ? by(400, 310) : by(420, 320));
    case 'vitD':
      return reach(age > 70 ? 20 : 15);
    case 'vitB12':
      return reach(2.4);
    default:
      return null;
  }
}

// ─── Comidas del día ────────────────────────────────────────────────────────────

export const meals = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type Meal = (typeof meals)[number];

export type MealShares = Record<Meal, number>;
/** Qué parte del día va en cada comida, en porcentaje. */
export const mealPlans = {
  standard: { breakfast: 25, lunch: 35, dinner: 30, snack: 10 },
  bigLunch: { breakfast: 20, lunch: 40, dinner: 25, snack: 15 },
  twoMeals: { breakfast: 0, lunch: 50, dinner: 50, snack: 0 },
  even: { breakfast: 25, lunch: 25, dinner: 25, snack: 25 },
} as const satisfies Record<string, MealShares>;
export type MealPlan = keyof typeof mealPlans;

/** La comida que toca a esta hora. */
export function mealAt(hour: number): Meal {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  return hour >= 19 || hour < 2 ? 'dinner' : 'snack';
}

export type FoodEntry = {
  id: string;
  meal: Meal;
  food: Food;
  /** En la unidad del alimento. */
  amount: number;
};

export type ActivityEntry = { id: string; name: string; minutes: number; kcal: number };

export type FoodDay = {
  entries: FoodEntry[];
  activities: ActivityEntry[];
  /** Cada vaso, en ml: así se puede deshacer el último. */
  water: number[];
  /** La meta de ese día: cambiarla después no cambia cómo te fue. */
  goalKcal?: number;
};

export const emptyDay: FoodDay = { entries: [], activities: [], water: [] };

export const entryNutrition = ({ food, amount }: FoodEntry): Nutrition =>
  scaleNutrition(food.per100, amount);
export const dayNutrition = (entries: readonly FoodEntry[]): Nutrition =>
  sumNutrition(entries.map(entryNutrition));
export const waterOf = (day: FoodDay): number => day.water.reduce((total, ml) => total + ml, 0);

// ─── Gasto ──────────────────────────────────────────────────────────────────────

/**
 * Compendium of Physical Activities 2024: cuántas veces el gasto en reposo cuesta cada una.
 * El código está al lado para poder comprobarlo.
 */
export const activityCatalog = [
  { id: 'weights', name: 'Pesas', met: 3.5 }, // 02054
  { id: 'heavyWeights', name: 'Pesas, intenso', met: 6 }, // 02050
  { id: 'calisthenics', name: 'Peso corporal', met: 3 }, // 02056
  { id: 'circuit', name: 'Circuito', met: 5 }, // 02035
  { id: 'hiit', name: 'HIIT', met: 7 }, // 02210
  { id: 'rowing', name: 'Remo', met: 5 }, // 02071
  { id: 'walk', name: 'Caminar', met: 3.5 }, // 17160
  { id: 'hike', name: 'Senderismo', met: 5.3 }, // 17082
  { id: 'stairs', name: 'Subir escaleras', met: 6.8 }, // 17131
  { id: 'bike', name: 'Bicicleta', met: 7 }, // 01014
  { id: 'spinning', name: 'Bicicleta fija', met: 6.8 }, // 01200
  { id: 'elliptical', name: 'Elíptica', met: 5 }, // 02048
  { id: 'rope', name: 'Saltar la cuerda', met: 11 }, // 02068
  { id: 'swim', name: 'Nadar', met: 5.8 }, // 18292
  { id: 'soccer', name: 'Fútbol', met: 7 }, // 15610
  { id: 'basketball', name: 'Básquet', met: 7.5 }, // 15055
  { id: 'tennis', name: 'Tenis', met: 6.8 }, // 15675
  { id: 'volleyball', name: 'Vóley', met: 4 }, // 15710
  { id: 'boxing', name: 'Boxeo con bolsa', met: 5.8 }, // 15110
  { id: 'martial', name: 'Artes marciales', met: 5.3 }, // 15425
  { id: 'climb', name: 'Escalada', met: 5.8 }, // 15537
  { id: 'dance', name: 'Baile', met: 5 }, // 03010
  { id: 'aerobics', name: 'Aeróbicos', met: 7.3 }, // 02000
  { id: 'pilates', name: 'Pilates', met: 2.8 }, // 02105
  { id: 'yoga', name: 'Yoga', met: 2.3 }, // 02175
  { id: 'golf', name: 'Golf', met: 4.5 }, // 15255
] as const satisfies readonly { id: string; name: string; met: number }[];

/** Lo que gasta por encima del reposo, que ya está en la meta del día. */
export const activityKcal = (met: number, weightKg: number, minutes: number): number =>
  Math.round(Math.max(0, met - 1) * weightKg * (minutes / 60));

/** Un entreno de Forge: pesas con sus descansos. Uno que quedó abierto no suma un día entero. */
const MAX_WORKOUT_MIN = 180;
export const workoutKcal = (weightKg: number, durationSec: number): number =>
  activityKcal(3.5, weightKg, Math.min(durationSec / 60, MAX_WORKOUT_MIN));

/** Correr cuesta cerca de 1 kcal por kilo y por kilómetro, se vaya rápido o despacio. */
export const runKcal = (weightKg: number, distanceM: number): number =>
  Math.round((weightKg * distanceM) / 1000);

// ─── Cómo vienes ────────────────────────────────────────────────────────────────

/** Los últimos `count` días hasta hoy, del más viejo al más nuevo. Sin registro va `null`. */
export function lastDays(
  days: Readonly<Record<string, FoodDay>>,
  today: string,
  count: number,
): { date: string; day: FoodDay | null }[] {
  return Array.from({ length: count }, (_, index) => {
    const date = addDays(today, index - count + 1);
    const day = days[date];
    return { date, day: day && day.entries.length > 0 ? day : null };
  });
}

/** Días seguidos anotando comida. Hoy todavía no corta: el día no terminó. */
export function loggedStreak(days: Readonly<Record<string, FoodDay>>, today: string): number {
  const has = (date: string) => (days[date]?.entries.length ?? 0) > 0;
  let date = has(today) ? today : addDays(today, -1);
  let streak = 0;
  for (; has(date); date = addDays(date, -1)) streak += 1;
  return streak;
}

/** El promedio de los días con registro: uno sin anotar no es un día sin comer. */
export function averageNutrition(days: readonly FoodDay[]): Nutrition | null {
  const logged = days.filter(({ entries }) => entries.length > 0);
  if (logged.length === 0) return null;
  const total = sumNutrition(logged.map(({ entries }) => dayNutrition(entries)));
  return scaleNutrition(total, 100 / logged.length);
}

export type WeightEntry = { date: string; kg: number };

/**
 * Cuánto cambias por semana, según la recta que mejor sigue tus pesos. Con menos de dos semanas el
 * agua pesa más que la tendencia: no se dice nada.
 */
export function weeklyChange(weights: readonly WeightEntry[]): number | null {
  const first = weights[0];
  const last = weights.at(-1);
  if (!first || !last || weights.length < 3 || daysBetween(first.date, last.date) < 14) return null;
  const points = weights.map(({ date, kg }) => ({ x: daysBetween(first.date, date), y: kg }));
  const mean = (pick: (p: { x: number; y: number }) => number) =>
    points.reduce((total, point) => total + pick(point), 0) / points.length;
  const mx = mean(({ x }) => x);
  const my = mean(({ y }) => y);
  const top = points.reduce((total, { x, y }) => total + (x - mx) * (y - my), 0);
  const bottom = points.reduce((total, { x }) => total + (x - mx) ** 2, 0);
  return (top / bottom) * 7;
}

// ─── Ayuno ──────────────────────────────────────────────────────────────────────

/** Horas sin comer. Más largo que esto, solo con un profesional. */
export const fastingPlans = [12, 14, 16, 18] as const;
export type Fast = { startedAt: number; hours: number };

export function fastProgress({ startedAt, hours }: Fast, now: number) {
  const elapsedSec = Math.max(0, Math.floor((now - startedAt) / 1000));
  const totalSec = hours * 3600;
  return {
    elapsedSec,
    leftSec: Math.max(0, totalSec - elapsedSec),
    share: Math.min(1, elapsedSec / totalSec),
    done: elapsedSec >= totalSec,
  };
}
