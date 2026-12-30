import { Button, HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  activityBackgroundTint,
  buttonStyle,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  monospacedDigit,
  multilineTextAlignment,
  padding,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { addUserInteractionListener, createLiveActivity } from 'expo-widgets';

import type { Live, LiveAction, LiveSurface } from './types';

/**
 * La isla dinámica y la pantalla bloqueada del iPhone. La isla es siempre negra: por eso los colores
 * son fijos y no los del tema. Los relojes los mueve el sistema, sin despertar a la app.
 */
const activity = createLiveActivity<Live>('ForgeEnVivo', (live, { isStale }) => {
  // Corre dentro del widget: no puede usar nada de afuera de esta función.
  'widget';
  const fire = '#FF6A2B';
  const white = '#FFFFFF';
  const soft = '#A9B0BB';
  const isRest = live.kind === 'rest';
  const isRun = live.kind === 'run';
  // El descanso terminó y nadie abrió la app: se dice, en lugar de dejar un 0:00.
  const over = isRest && isStale === true;
  const symbol = isRun ? 'figure.run' : isRest ? 'timer' : 'flame.fill';
  const title = over
    ? 'Descanso terminado'
    : isRest
      ? 'Descanso'
      : isRun
        ? live.pausedAt === null
          ? 'Corriendo'
          : 'En pausa'
        : live.title;
  const detail = isRun ? live.distance : live.next ? 'Sigue: ' + live.next : 'Entreno en curso';
  const range = isRest
    ? { lower: new Date(Math.min(live.startedAt, live.endsAt)), upper: new Date(live.endsAt) }
    : {
        lower: new Date(live.startedAt),
        // El sistema apaga la isla a las 8 horas.
        upper: new Date(live.startedAt + 8 * 3600 * 1000),
      };
  const pauseTime = isRun && live.pausedAt !== null ? new Date(live.pausedAt) : undefined;

  const clock = (size: number, width: number) =>
    over ? (
      <Image systemName="checkmark" size={size * 0.8} color={fire} />
    ) : (
      <Text
        timerInterval={range}
        countsDown={isRest}
        pauseTime={pauseTime}
        modifiers={[
          font({ size, weight: 'bold', design: 'rounded' }),
          monospacedDigit(),
          foregroundStyle(isRest ? fire : white),
          multilineTextAlignment('trailing'),
          lineLimit(1),
          frame({ width, alignment: 'trailing' }),
        ]}
      />
    );
  const words = (
    <VStack alignment="leading" spacing={2}>
      <Text
        modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(white), lineLimit(1)]}
      >
        {title}
      </Text>
      <Text modifiers={[font({ size: 14 }), foregroundStyle(soft), lineLimit(1)]}>{detail}</Text>
    </VStack>
  );
  const rest =
    isRest && !over ? (
      <VStack spacing={10}>
        <ProgressView timerInterval={range} modifiers={[tint(fire)]} />
        <HStack spacing={10}>
          <Button target="mas" label="+15 s" modifiers={[buttonStyle('bordered'), tint(white)]} />
          <Button
            target="saltar"
            label="Saltar"
            modifiers={[buttonStyle('bordered'), tint(fire)]}
          />
          <Spacer />
        </HStack>
      </VStack>
    ) : null;

  return {
    banner: (
      <VStack spacing={12} modifiers={[padding({ all: 16 }), activityBackgroundTint('#0E0F12')]}>
        <HStack spacing={12}>
          <Image systemName={symbol} size={24} color={fire} />
          {words}
          <Spacer />
          {clock(32, 116)}
        </HStack>
        {rest}
      </VStack>
    ),
    compactLeading: <Image systemName={symbol} size={15} color={fire} />,
    compactTrailing: isRun ? (
      <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(white)]}>
        {live.distance}
      </Text>
    ) : (
      clock(14, 52)
    ),
    minimal: <Image systemName={symbol} size={14} color={fire} />,
    expandedLeading: <Image systemName={symbol} size={26} color={fire} />,
    expandedCenter: words,
    expandedTrailing: clock(26, 92),
    expandedBottom: rest,
  };
});

const isAction = (target: string): target is LiveAction => target === 'mas' || target === 'saltar';

export const surface: LiveSurface | null = {
  show: async (live) => {
    const staleAt = live.kind === 'rest' ? new Date(live.endsAt) : undefined;
    const [current] = activity.getInstances();
    if (current) await current.update(live, staleAt);
    // Al tocarla abre donde se está: el entreno o la carrera.
    else activity.start(live, live.kind === 'run' ? 'forge://carrera' : 'forge://entreno', staleAt);
    return true;
  },
  hide: async () => {
    await Promise.all(activity.getInstances().map((one) => one.end('immediate')));
  },
  onAction: (listener) => {
    const subscription = addUserInteractionListener(({ target }) => {
      if (isAction(target)) listener(target);
    });
    return () => subscription.remove();
  },
};
