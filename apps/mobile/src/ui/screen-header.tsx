import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from './text';
import { size, space } from './theme';
import { makeStyles } from './theme-provider';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  /** Botones-ícono a la derecha. */
  right?: ReactNode;
};

/** El título de la pantalla, grande y a la izquierda, con sus acciones al costado. */
export function ScreenHeader({ title, subtitle, right }: ScreenHeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text variant="title" accessibilityRole="header">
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
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
}));
