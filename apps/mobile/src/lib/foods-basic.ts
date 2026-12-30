import type { Food } from '@forge/shared';

import data from './foods-basic.json';

/** Lo de todos los días, con los datos de USDA FoodData Central (dominio público). Sin señal también está. */
export const basicFoods: readonly Food[] = (data as readonly Omit<Food, 'source'>[]).map(
  (food) => ({ ...food, source: 'basic' }),
);
