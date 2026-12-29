import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, space } from './theme';
import { makeStyles } from './theme-provider';

type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Lo que flota sobre un mapa o una lista. Dentro de una pantalla no hace falta: alcanza el aire. */
export function Card({ children, style }: CardProps) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.surface,
    backgroundColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
}));
