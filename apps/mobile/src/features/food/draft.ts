import type { Food, Ingredient, Meal } from '@forge/shared';
import { create } from 'zustand';

/** Lo que pasa de una pantalla de Comida a otra: no entra en un link. */
type Draft = {
  /** El alimento abierto. `entryId`: ya está anotado y se está cambiando. */
  open: { food: Food; amount: number; entryId?: string; ingredient?: number } | null;
  /** La receta que se está armando. `null`: buscar anota en el día. */
  recipe: { id: string | null; name: string; portions: string; items: Ingredient[] } | null;
  /** Se acaba de anotar o borrar algo: se dice, y se puede deshacer. */
  notice: { message: string; undo: () => void } | null;
};
export const useDraft = create<Draft>()(() => ({ open: null, recipe: null, notice: null }));

export const newRecipe = { id: null, name: '', portions: '1', items: [] };
export const say = (message: string, undo: () => void): void =>
  useDraft.setState({ notice: { message, undo } });

/** El día y la comida en la que se anota, tal como van en el link. */
export type FoodParams = { date?: string; meal?: Meal };
