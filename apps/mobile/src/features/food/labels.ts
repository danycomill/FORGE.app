import {
  energyIn,
  formatNumber,
  type ActivityLevel,
  type EnergyUnit,
  type Food,
  type Macro,
  type Meal,
  type MealPlan,
  type Nutrient,
} from '@forge/shared';
import {
  ChefHat,
  Cookie,
  CupSoda,
  Flame,
  Moon,
  Sun,
  Sunrise,
  Utensils,
  type LucideIcon,
} from 'lucide-react-native';

import { usePrefs } from '@/lib/food';
import type { ThemeColors } from '@/ui/theme';

export const mealLabels: Record<Meal, string> = {
  breakfast: 'Desayuno',
  lunch: 'Almuerzo',
  dinner: 'Cena',
  snack: 'Snacks',
};
/** "Agregar al desayuno". */
export const mealTargets: Record<Meal, string> = {
  breakfast: 'al desayuno',
  lunch: 'al almuerzo',
  dinner: 'a la cena',
  snack: 'a snacks',
};
export const mealIcons: Record<Meal, LucideIcon> = {
  breakfast: Sunrise,
  lunch: Sun,
  dinner: Moon,
  snack: Cookie,
};

export const macroLabels: Record<Macro, string> = {
  protein: 'Proteína',
  carbs: 'Carbohidratos',
  fat: 'Grasa',
};

export const mealPlanLabels: Record<MealPlan, { title: string; detail: string }> = {
  standard: { title: 'Clásico', detail: 'Almuerzo fuerte y algo entre comidas' },
  bigLunch: { title: 'Almuerzo grande', detail: 'La mayor parte al mediodía' },
  twoMeals: { title: 'Dos comidas', detail: 'Almuerzo y cena, mitad y mitad' },
  even: { title: 'Parejo', detail: 'Lo mismo en las cuatro' },
};

export const activityLabels: Record<ActivityLevel, { title: string; detail: string }> = {
  sedentary: { title: 'Casi siempre sentado', detail: 'Oficina, estudio o manejar' },
  low: { title: 'Algo de movimiento', detail: 'Caminas un rato casi todos los días' },
  active: { title: 'Bastante de pie', detail: 'Atiendes, enseñas o caminas mucho' },
  very: { title: 'Trabajo físico', detail: 'Obra, reparto o campo' },
};

/** Lo que se muestra después de los macros, con su unidad. */
export const nutrientLabels: Partial<Record<Nutrient, { label: string; unit: string }>> = {
  sugars: { label: 'Azúcares', unit: 'g' },
  fiber: { label: 'Fibra', unit: 'g' },
  satFat: { label: 'Grasa saturada', unit: 'g' },
  sodium: { label: 'Sodio', unit: 'mg' },
  potassium: { label: 'Potasio', unit: 'mg' },
  calcium: { label: 'Calcio', unit: 'mg' },
  magnesium: { label: 'Magnesio', unit: 'mg' },
  iron: { label: 'Hierro', unit: 'mg' },
  vitD: { label: 'Vitamina D', unit: 'µg' },
  vitB12: { label: 'Vitamina B12', unit: 'µg' },
};
export const otherNutrients = Object.keys(nutrientLabels) as Nutrient[];

/** "12", "2,4", "0,35": con más decimales cuanto más chico. */
export const formatNutrient = (value: number): string =>
  formatNumber(value, value >= 10 ? 0 : value >= 1 ? 1 : 2);

type Look = { icon: LucideIcon; ink: keyof ThemeColors; paper: keyof ThemeColors };
const green = { ink: 'inkGreen', paper: 'paperGreen' } as const;
const yellow = { ink: 'inkYellow', paper: 'paperYellow' } as const;
const blue = { ink: 'inkBlue', paper: 'paperBlue' } as const;
/** Lo que no tiene dibujo propio. Nunca otro alimento: una manzana en un mango confunde. */
export function foodLook({ source, kind }: Pick<Food, 'source' | 'kind'>): Look {
  if (source === 'recipe') return { icon: ChefHat, ...green };
  if (source === 'quick') return { icon: Flame, ink: 'inkRed', paper: 'paperRed' };
  return kind === 'drink' ? { icon: CupSoda, ...blue } : { icon: Utensils, ...yellow };
}

/** "120 g", "1 vaso · 250 ml". */
export function amountLabel({ serving, unit, source }: Food, amount: number): string {
  if (source === 'quick') return 'Solo calorías';
  const plain = `${formatNumber(amount, Number.isInteger(amount) ? 0 : 1)} ${unit}`;
  return serving && Math.abs(serving.amount - amount) < 0.5 ? `${serving.label} · ${plain}` : plain;
}

/** Lo que se ofrece la primera vez: una porción, o 100. */
export const usualAmount = ({ serving }: Food): number => serving?.amount ?? 100;

const unitLabels: Record<EnergyUnit, string> = { kcal: 'kcal', kJ: 'kJ' };
/** Las calorías en la unidad elegida: el número escrito y su nombre. */
export function useEnergy() {
  const { unit } = usePrefs();
  return {
    unit: unitLabels[unit],
    /** "1.240". */
    show: (kcal: number) => formatNumber(energyIn(kcal, unit)),
    /** "1.240 kcal". */
    full: (kcal: number) => `${formatNumber(energyIn(kcal, unit))} ${unitLabels[unit]}`,
  };
}
