import { requireOptionalNativeModule, type NativeModule } from 'expo';

import type { LiveAction, LiveSurface } from './types';

type Content = {
  title: string;
  text: string | null;
  clock: number;
  countDown: boolean;
  url: string;
  actions: { id: LiveAction; label: string }[];
};

declare class ForgeLive extends NativeModule<{ onAction: (event: { id: LiveAction }) => void }> {
  show(content: Content): boolean;
  hide(): void;
}

/** Una build anterior no trae el módulo (modules/forge-live). */
const native = requireOptionalNativeModule<ForgeLive>('ForgeLive');

/** Una notificación fija con el reloj andando; en Android 16 sube a la barra de estado. */
export const surface: LiveSurface | null = native && {
  show: (live) => {
    switch (live.kind) {
      case 'rest':
        return native.show({
          title: 'Descanso',
          text: live.next ? `Sigue: ${live.next}` : null,
          clock: live.endsAt,
          countDown: true,
          url: 'forge://entreno',
          actions: [
            { id: 'mas', label: '+15 s' },
            { id: 'saltar', label: 'Saltar' },
          ],
        });
      case 'workout':
        return native.show({
          title: live.title,
          text: live.next ? `Sigue: ${live.next}` : 'Entreno en curso',
          clock: live.startedAt,
          countDown: false,
          url: 'forge://entreno',
          actions: [],
        });
      case 'run':
        // Al correr, Android ya muestra la notificación fija del GPS (run-tracking.ts).
        native.hide();
        return true;
    }
  },
  hide: () => native.hide(),
  onAction: (listener) => {
    const subscription = native.addListener('onAction', ({ id }) => listener(id));
    return () => subscription.remove();
  },
};
