import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Forged, type ForgedName } from './forged';
import { Text, type TextVariant } from './text';
import { size, space } from './theme';
import { makeStyles } from './theme-provider';

type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  titleVariant?: TextVariant;
  /** Botones-ícono a la derecha. */
  right?: ReactNode;
  /** De qué se trata la pantalla, forjado en acero, a la derecha del título. */
  object?: ForgedName;
};

const OBJECT = 148;

/** El título de la pantalla, grande y a la izquierda, con sus acciones o su objeto al costado. */
export function ScreenHeader({
  title,
  subtitle,
  titleVariant = 'title',
  right,
  object,
}: ScreenHeaderProps) {
  const styles = useStyles();
  return (
    <View style={[styles.row, object && styles.withObject]}>
      {object ? (
        <View pointerEvents="none" style={styles.object}>
          <Forged alive name={object} size={OBJECT} />
        </View>
      ) : null}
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
  // El título apoya en la base del objeto, que sube hasta la altura de la flecha de volver.
  withObject: { minHeight: OBJECT - space.xxl, alignItems: 'flex-end' },
  object: { position: 'absolute', right: -space.lg, bottom: -space.md },
  text: { flex: 1, gap: space.xs, paddingTop: space.xs },
  // El ícono, y no su zona de toque, llega al margen.
  actions: { flexDirection: 'row', alignItems: 'center', marginRight: -space.md },
}));
