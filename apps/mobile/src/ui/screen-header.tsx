import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Logo } from './logo';
import { Text, type TextVariant } from './text';
import { space } from './theme';
import { makeStyles } from './theme-provider';

type ScreenHeaderProps = {
  title: string;
  /** Dibuja el logo en lugar del título. */
  logo?: boolean;
  /** Fecha o contexto arriba del título ("VIERNES 27 NOV"). */
  eyebrow?: string;
  subtitle?: string;
  titleVariant?: TextVariant;
  /** Botones-ícono o avatar a la derecha. */
  right?: ReactNode;
};

/** Cabecera de pantalla: eyebrow + título Unbounded + acciones a la derecha. */
export function ScreenHeader({
  title,
  logo = false,
  eyebrow,
  subtitle,
  titleVariant = 'title',
  right,
}: ScreenHeaderProps) {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        {eyebrow ? (
          <Text variant="label" tone="secondary">
            {eyebrow}
          </Text>
        ) : null}
        {logo ? (
          <Logo size={24} />
        ) : (
          <Text variant={titleVariant} accessibilityRole="header">
            {title}
          </Text>
        )}
        {subtitle ? (
          <Text variant="bodySm" tone="secondary" numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.actions}>{right}</View> : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  text: { flex: 1, gap: space.xs },
  subtitle: { marginTop: -space.xs / 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
}));
