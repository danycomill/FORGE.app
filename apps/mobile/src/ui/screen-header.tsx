import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text, type TextVariant } from './text';
import { size, space } from './theme';
import { makeStyles } from './theme-provider';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  titleVariant?: TextVariant;
  /** Botones-ícono a la derecha. */
  right?: ReactNode;
};

/** El título de la pantalla, grande y a la izquierda, con sus acciones al costado. */
export function ScreenHeader({
  title,
  subtitle,
  titleVariant = 'title',
  right,
}: ScreenHeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text variant={titleVariant} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text tone="secondary">{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.actions}>{right}</View> : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    minHeight: size.touch,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  text: { flex: 1, gap: space.xs, paddingTop: space.xs },
  // El ícono, y no su zona de toque, llega al margen.
  actions: { flexDirection: 'row', alignItems: 'center', marginRight: -space.md },
}));
