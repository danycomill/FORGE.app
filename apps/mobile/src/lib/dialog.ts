import type { AlertButton } from 'react-native';
import { create } from 'zustand';

export type Question = { title: string; message?: string; buttons: readonly AlertButton[] };

export const useDialog = create<{ question: Question | null }>(() => ({ question: null }));

/**
 * Pregunta o menú de la app, con la misma forma que `Alert.alert`. Se dibuja en `DialogHost`. Tocar
 * afuera o volver atrás es lo mismo que elegir el botón `cancel`.
 */
export function ask(title: string, message?: string, buttons?: readonly AlertButton[]): void {
  useDialog.setState({
    question: { title, message, buttons: buttons ?? [{ text: 'Entendido', style: 'cancel' }] },
  });
}
