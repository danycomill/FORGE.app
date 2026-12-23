import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, space } from './theme';
import { makeStyles } from './theme-provider';

type CardProps = {
  children: ReactNode;
  /** Card "caliente": lo tuyo o lo destacado (tu fila en el ranking, el plan recomendado). */
  hot?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Card base: `surface`, radio 24, padding 16 y borde sutil (docs/16 §4). */
export function Card({ children, hot = false, style }: CardProps) {
  const styles = useStyles();
  return <View style={[styles.card, hot && styles.hot, style]}>{children}</View>;
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  hot: {
    borderWidth: 1.5,
    borderColor: colors.fire,
    backgroundColor: colors.hotSurface,
  },
}));
