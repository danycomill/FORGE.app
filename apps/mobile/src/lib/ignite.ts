import { create } from 'zustand';

type Ignition = { id: number; x: number; y: number; onCovered: () => void };

/** El encendido que se está viendo, si hay uno (lo dibuja `IgniteHost`). */
export const useIgnition = create<{ current: Ignition | null }>(() => ({ current: null }));

let nextId = 1;

/**
 * Enciende la pantalla desde el punto que se tocó y, cuando el fuego la tapa, llama a `onCovered`
 * (abrir el entreno, salir a correr): lo nuevo aparece detrás, al apagarse.
 */
export function ignite(at: { x: number; y: number }, onCovered: () => void): void {
  if (useIgnition.getState().current) return;
  useIgnition.setState({ current: { id: nextId++, ...at, onCovered } });
}

export const endIgnition = (): void => useIgnition.setState({ current: null });
