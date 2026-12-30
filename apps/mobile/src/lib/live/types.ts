/** Lo que está pasando ahora, para mostrarlo fuera de su pantalla. */
export type Live =
  | {
      kind: 'workout';
      title: string;
      /** Milisegundos desde 1970: el reloj lo mueve el sistema. */
      startedAt: number;
      next: string | null;
    }
  | { kind: 'rest'; startedAt: number; endsAt: number; next: string | null }
  | {
      kind: 'run';
      /** Desde cuándo contaría el reloj si no hubiera pausas. */
      startedAt: number;
      /** En pausa, cuándo se frenó. */
      pausedAt: number | null;
      distance: string;
    };

export type LiveAction = 'mas' | 'saltar';

/** Dónde lo muestra cada sistema: la isla del iPhone o una notificación fija en Android. */
export type LiveSurface = {
  /** `false`: no se pudo, se prueba en el próximo cambio. */
  show: (live: Live) => boolean | Promise<boolean>;
  hide: () => void | Promise<void>;
  onAction: (listener: (action: LiveAction) => void) => () => void;
};
