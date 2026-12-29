import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from './text';
import { radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

type PlateProps = {
  children: ReactNode;
  /** Un nombre corto, con lo que se quiera al costado. */
  title?: string;
  aside?: ReactNode;
  /** Recién salida del fuego: para lo que está pasando ahora. */
  hot?: boolean;
  /** Toda la placa se toca. */
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Una placa de acero: junta los datos de un mismo tema. Se distingue del fondo por cómo le pega la
 * luz de arriba, no por un borde. Nunca va una dentro de otra.
 */
export function Plate({
  children,
  title,
  aside,
  hot = false,
  onPress,
  accessibilityLabel,
  style,
}: PlateProps) {
  const { gradients } = useTheme();
  const styles = useStyles();
  const inside = (
    <>
      <LinearGradient
        colors={hot ? gradients.hotPlate : gradients.plate}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.edge} />
      {title || aside ? (
        <View style={styles.header}>
          {title ? (
            <Text variant="name" accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
          ) : null}
          {aside}
        </View>
      ) : null}
      {children}
    </>
  );
  if (!onPress) return <View style={[styles.plate, style]}>{inside}</View>;
  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[styles.plate, style]}
    >
      {inside}
    </Touch>
  );
}

const useStyles = makeStyles(({ colors, scheme }) => ({
  plate: {
    gap: space.lg,
    padding: space.xl,
    overflow: 'hidden',
    borderRadius: radius.surface,
    backgroundColor: colors.surface,
    shadowColor: colors.shadow,
    shadowOpacity: scheme === 'dark' ? 0 : 0.07,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  edge: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.surface,
    borderTopWidth: 1,
    borderColor: colors.edge,
  },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  title: { flexShrink: 1 },
}));
