import {
  activityKcal,
  ageOn,
  averageNutrition,
  canLose,
  dailyGoal,
  dayNutrition,
  defaultSplit,
  emptyDay,
  energyIn,
  fastProgress,
  kcalFrom,
  kcalFromMacros,
  lastDays,
  loggedStreak,
  maintenanceKcal,
  mealAt,
  mealPlans,
  minTargetKg,
  recipeFood,
  referenceIntake,
  runKcal,
  sumNutrition,
  weeklyChange,
  weeksToTarget,
  workoutKcal,
  type Food,
  type FoodDay,
  type NutritionProfile,
} from './nutrition';

const rice: Food = {
  id: 'rice',
  source: 'basic',
  name: 'Arroz',
  unit: 'g',
  per100: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4 },
};
const oil: Food = {
  id: 'oil',
  source: 'basic',
  name: 'Aceite',
  unit: 'ml',
  per100: { kcal: 884, protein: 0, carbs: 0, fat: 100 },
};

const today = '2026-12-29';
const profile: NutritionProfile = {
  sex: 'male',
  birthDate: '1996-06-15',
  heightCm: 180,
  weightKg: 80,
  activity: 'low',
  goal: 'keep',
  weeklyKg: 0.5,
  targetKg: null,
  adjustKcal: 0,
  split: defaultSplit,
};

describe('nutrientes', () => {
  it('un dato que falta no se cuenta como cero', () => {
    const total = dayNutrition([
      { id: '1', meal: 'lunch', food: rice, amount: 200 },
      { id: '2', meal: 'lunch', food: oil, amount: 10 },
    ]);
    expect(total.kcal).toBeCloseTo(348.4);
    expect(total.fat).toBeCloseTo(10.6);
    expect(total.fiber).toBeCloseTo(0.8);
    expect(total.iron).toBeUndefined();
    expect(sumNutrition([])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  });

  it('pasa entre kcal y kJ', () => {
    expect(energyIn(100, 'kJ')).toBe(418);
    expect(energyIn(100.4, 'kcal')).toBe(100);
    expect(kcalFrom(418.4, 'kJ')).toBeCloseTo(100);
    expect(kcalFromMacros({ protein: 10, carbs: 20, fat: 5 })).toBe(165);
  });
});

describe('recipeFood', () => {
  it('reparte lo de todos los ingredientes por 100 g y por porción', () => {
    const food = recipeFood({
      id: 'r',
      name: 'Arroz con aceite',
      portions: 2,
      items: [
        { food: rice, amount: 300 },
        { food: oil, amount: 20 },
      ],
    });
    expect(food.serving).toEqual({ label: '1 porción', amount: 160 });
    // 390 + 176,8 kcal en 320 g.
    expect(food.per100.kcal).toBeCloseTo(177.125);
  });

  it('sin ingredientes no divide por cero', () => {
    const food = recipeFood({ id: 'r', name: 'Vacía', portions: 0, items: [] });
    expect(food.per100.kcal).toBe(0);
    expect(food.serving?.amount).toBe(1);
  });
});

describe('meta', () => {
  it('cuenta los años cumplidos', () => {
    expect(ageOn('1996-12-29', today)).toBe(30);
    expect(ageOn('1996-12-30', today)).toBe(29);
  });

  it('usa la ecuación del IOM, con el promedio si el sexo es otro', () => {
    expect(maintenanceKcal(profile, 30)).toBeCloseTo(2858.8, 0);
    const female = maintenanceKcal({ ...profile, sex: 'female' }, 30);
    expect(female).toBeCloseTo(2517.5, 0);
    expect(maintenanceKcal({ ...profile, sex: 'other' }, 30)).toBeCloseTo((2858.8 + female) / 2, 0);
  });

  it('baja o sube 550 kcal por cada medio kilo por semana', () => {
    expect(dailyGoal(profile, today)).toMatchObject({ kcal: 2860, floored: false });
    expect(dailyGoal({ ...profile, goal: 'lose' }, today).kcal).toBe(2310);
    expect(dailyGoal({ ...profile, goal: 'gain' }, today).kcal).toBe(3410);
    expect(dailyGoal({ ...profile, adjustKcal: -100 }, today).kcal).toBe(2760);
  });

  it('reparte los macros en gramos', () => {
    expect(dailyGoal({ ...profile, adjustKcal: 2000 - 2859 }, today).macros).toEqual({
      protein: 125,
      carbs: 225,
      fat: 67,
    });
  });

  it('nunca propone menos del mínimo', () => {
    const small: NutritionProfile = {
      ...profile,
      sex: 'female',
      heightCm: 155,
      weightKg: 55,
      activity: 'sedentary',
      goal: 'lose',
      weeklyKg: 0.75,
    };
    expect(dailyGoal(small, today)).toMatchObject({ kcal: 1200, floored: true });
  });

  it('no propone bajar a menores ni a quien ya pesa poco', () => {
    const teen = { ...profile, birthDate: '2010-01-01', goal: 'lose' as const };
    expect(canLose(teen, 16)).toBe(false);
    const goal = dailyGoal(teen, today);
    expect(goal.kcal).toBeCloseTo(goal.maintenance, -1);
    expect(dailyGoal({ ...teen, adjustKcal: -800 }, today)).toMatchObject({ floored: true });
    expect(canLose({ heightCm: 180, weightKg: 59 }, 30)).toBe(false);
    expect(minTargetKg(180)).toBe(60);
  });

  it('dice cuántas semanas faltan', () => {
    const goal = { goal: 'lose', weightKg: 80, targetKg: 75.2, weeklyKg: 0.5 } as const;
    expect(weeksToTarget(goal)).toBe(10);
    expect(weeksToTarget({ ...goal, targetKg: 81 })).toBeNull();
    expect(weeksToTarget({ ...goal, goal: 'keep' })).toBeNull();
  });

  it('la referencia cambia con la edad y el sexo, y el azúcar no tiene', () => {
    expect(referenceIntake('iron', { sex: 'female', age: 30, kcal: 2000 })?.amount).toBe(18);
    expect(referenceIntake('iron', { sex: 'female', age: 60, kcal: 2000 })?.amount).toBe(8);
    expect(referenceIntake('satFat', { sex: 'male', age: 30, kcal: 2000 })).toEqual({
      amount: 22,
      limit: true,
    });
    expect(referenceIntake('sugars', { sex: 'male', age: 30, kcal: 2000 })).toBeNull();
  });
});

describe('gasto', () => {
  it('cuenta lo que va por encima del reposo', () => {
    expect(activityKcal(7, 80, 30)).toBe(240);
    expect(activityKcal(0.9, 80, 30)).toBe(0);
    expect(workoutKcal(80, 3600)).toBe(200);
    expect(runKcal(80, 5000)).toBe(400);
  });

  it('un entreno que quedó abierto no suma un día entero', () => {
    expect(workoutKcal(80, 50 * 3600)).toBe(600);
  });
});

describe('el día', () => {
  it('propone la comida según la hora', () => {
    expect([8, 13, 17, 21, 1, 3].map(mealAt)).toEqual([
      'breakfast',
      'lunch',
      'snack',
      'dinner',
      'dinner',
      'snack',
    ]);
  });

  it('todos los repartos suman 100', () => {
    for (const plan of Object.values(mealPlans)) {
      expect(Object.values(plan).reduce<number>((a, b) => a + b, 0)).toBe(100);
    }
  });
});

describe('cómo vienes', () => {
  const eaten = (amount: number): FoodDay => ({
    ...emptyDay,
    entries: [{ id: '1', meal: 'lunch', food: rice, amount }],
  });
  const days = {
    '2026-12-28': eaten(100),
    '2026-12-27': eaten(300),
    '2026-12-25': eaten(100),
    // Solo agua: no es un día con comida.
    '2026-12-26': { ...emptyDay, water: [250] },
  };

  it('la racha no se corta porque hoy todavía no anotaste', () => {
    expect(loggedStreak(days, today)).toBe(2);
    expect(loggedStreak({ ...days, [today]: eaten(50) }, today)).toBe(3);
    expect(loggedStreak({}, today)).toBe(0);
  });

  it('el promedio no cuenta los días sin anotar', () => {
    const week = lastDays(days, today, 7);
    expect(week).toHaveLength(7);
    expect(week[0]?.date).toBe('2026-12-23');
    expect(week.map(({ day }) => day !== null)).toEqual([
      false,
      false,
      true,
      false,
      true,
      true,
      false,
    ]);
    expect(averageNutrition([days['2026-12-28'], days['2026-12-27'], emptyDay])?.kcal).toBeCloseTo(
      260,
    );
    expect(averageNutrition([])).toBeNull();
  });

  it('la tendencia del peso necesita dos semanas', () => {
    const at = (date: string, kg: number) => ({ date, kg });
    expect(
      weeklyChange([at('2026-12-01', 80), at('2026-12-08', 79.5), at('2026-12-15', 79)]),
    ).toBeCloseTo(-0.5);
    expect(
      weeklyChange([at('2026-12-01', 80), at('2026-12-05', 79), at('2026-12-10', 78)]),
    ).toBeNull();
  });
});

describe('ayuno', () => {
  it('mide lo que pasó y avisa cuando termina', () => {
    const fast = { startedAt: 0, hours: 16 };
    expect(fastProgress(fast, 8 * 3_600_000)).toEqual({
      elapsedSec: 28_800,
      leftSec: 28_800,
      share: 0.5,
      done: false,
    });
    expect(fastProgress(fast, 17 * 3_600_000)).toMatchObject({ leftSec: 0, share: 1, done: true });
  });
});
