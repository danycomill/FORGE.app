import { foodSchema } from './nutrition';
import { offFood, offFoods } from './open-food-facts';

const yogurt = {
  code: '779123',
  product_name: ' Yogur natural ',
  brands: 'xx:danone,Otra',
  serving_quantity: '125',
  serving_size: '125 g',
  image_small_url: 'https://images.openfoodfacts.org/a.jpg',
  nutriments: {
    'energy-kcal_100g': 61,
    proteins_100g: '3.5',
    carbohydrates_100g: 4.7,
    fat_100g: 3.3,
    sodium_100g: 0.05,
    calcium_100g: 0.12,
    fiber_100g: 'traces',
  },
};

describe('offFood', () => {
  it('pasa el producto a un alimento, con los minerales en mg', () => {
    const food = offFood(yogurt);
    expect(food).toMatchObject({
      id: 'off:779123',
      name: 'Yogur natural',
      brand: 'danone',
      unit: 'g',
      serving: { label: '1 porción', amount: 125 },
    });
    expect(food?.per100.sodium).toBeCloseTo(50);
    expect(food?.per100.calcium).toBeCloseTo(120);
    // "traces" no es un número: falta, no es cero.
    expect(food?.per100).not.toHaveProperty('fiber');
    expect(foodSchema.safeParse(food).success).toBe(true);
  });

  it('saca las calorías de los kJ y reconoce las bebidas', () => {
    const food = offFood({
      ...yogurt,
      serving_size: '200 ml',
      nutriments: { ...yogurt.nutriments, 'energy-kcal_100g': '', 'energy-kj_100g': 418.4 },
    });
    expect(food?.per100.kcal).toBeCloseTo(100);
    expect(food?.unit).toBe('ml');
  });

  it('descarta lo que no se puede usar', () => {
    const nutriments = yogurt.nutriments;
    expect(offFood({ ...yogurt, product_name: '' })).toBeNull();
    expect(offFood({ ...yogurt, nutriments: {} })).toBeNull();
    expect(offFood({ ...yogurt, nutriments: { ...nutriments, fat_100g: null } })).toBeNull();
    expect(
      offFood({ ...yogurt, nutriments: { ...nutriments, 'energy-kcal_100g': 4000 } }),
    ).toBeNull();
    expect(offFood('nada')).toBeNull();
  });

  it('no repite el mismo producto', () => {
    expect(offFoods([yogurt, { ...yogurt, code: '2' }, null])).toHaveLength(1);
  });
});
