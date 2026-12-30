import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from './text';
import { radius, shadow, space } from './theme';
import { makeStyles } from './theme-provider';
import { Touch } from './touch';

type PlateProps = {
  children: ReactNode;
  /** Un nombre corto, con lo que se quiera al costado. */
  title?: string;
  aside?: ReactNode;
  /** Teñida: para lo que está pasando ahora. */
  hot?: boolean;
  /** Toda la tarjeta se toca. */
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** Una tarjeta: junta los datos de un mismo tema. Nunca va una dentro de otra. */
export function Plate({
  children,
  title,
  aside,
  hot = false,
  onPress,
  accessibilityLabel,
  style,
}: PlateProps) {
  const styles = useStyles();
  const inside = (
    <>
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
  const look = [styles.plate, hot && styles.hot, style];
  if (!onPress) return <View style={look}>{inside}</View>;
  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={look}
    >
      {inside}
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  plate: {
    gap: space.lg,
    padding: space.xl,
    borderRadius: radius.surface,
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  hot: { backgroundColor: colors.hotSurface },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  title: { flexShrink: 1 },
}));
