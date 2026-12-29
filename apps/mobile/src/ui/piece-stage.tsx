import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { Embers } from './embers';
import { space } from './theme';
import { makeStyles } from './theme-provider';

/** La pieza ocupa todo el alto que sobra: lo que sigue siempre entra sin deslizar. */
function usePieceSize(): number {
  const { width, height } = useWindowDimensions();
  return Math.round(Math.min(width * 1.02, height * 0.46, 460));
}

/** De la pieza: cuánto alto le toca, cuánto se sale por la derecha y cuánto sube. */
const ROOM = 1.02;
const BLEED = 0.26;
const LIFT = 0.12;

type PieceStageProps = {
  /** Dibuja la pieza del tamaño que le toca. */
  piece: (size: number) => ReactNode;
  /** Va abajo a la izquierda, sobre el borde de la pieza. */
  children: ReactNode;
  /** 0 a 1: cuántas brasas suben. */
  heat?: number;
  /** Con el scroll, la pieza se queda atrás y gira apenas. */
  scrollY?: SharedValue<number>;
};

/** La pieza, que se sale por la derecha, y sobre su borde lo primero que se lee. */
export function PieceStage({ piece, children, heat = 0, scrollY }: PieceStageProps) {
  const styles = useStyles();
  const size = usePieceSize();
  const drift = useAnimatedStyle(() => {
    const y = scrollY?.value ?? 0;
    return { transform: [{ translateY: y * 0.38 }, { rotate: `${y * 0.05}deg` }] };
  });
  return (
    <View style={{ height: size * ROOM }}>
      <Animated.View style={[styles.piece, { right: -size * BLEED, top: -size * LIFT }, drift]}>
        {piece(size)}
        <View pointerEvents="none" style={[styles.embers, { height: size * 0.7 }]}>
          <Embers heat={heat} height={size * 0.8} />
        </View>
      </Animated.View>
      <View style={styles.front} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  piece: { position: 'absolute' },
  embers: { position: 'absolute', left: '8%', right: '30%', top: 0 },
  front: { flex: 1, justifyContent: 'flex-end', gap: space.sm },
}));
