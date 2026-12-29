import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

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
};

/** La pieza, que se sale por la derecha, y sobre su borde lo primero que se lee. */
export function PieceStage({ piece, children }: PieceStageProps) {
  const styles = useStyles();
  const size = usePieceSize();
  return (
    <View style={{ height: size * ROOM }}>
      <View style={[styles.piece, { right: -size * BLEED, top: -size * LIFT }]}>{piece(size)}</View>
      <View style={styles.front} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  piece: { position: 'absolute' },
  front: { flex: 1, justifyContent: 'flex-end', gap: space.sm },
}));
