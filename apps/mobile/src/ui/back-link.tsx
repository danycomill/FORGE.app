import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { iconSize, radius, shadow, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Vuelve atrás. Quien entró por un link no tiene a dónde volver: va a Forja. */
export const goBack = (): void => (router.canGoBack() ? router.back() : router.replace('/'));

/** Arriba de las pantallas que se abren sobre las tabs: volver y, a la derecha, sus acciones. */
export function BackLink({ right, heading }: { right?: ReactNode; heading?: ReactNode }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.bar}>
      <Touch
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={goBack}
        style={styles.back}
      >
        <ChevronLeft color={colors.text} size={iconSize.tab} />
      </Touch>
      {heading ? <View style={{ flex: 1, marginHorizontal: space.sm }}>{heading}</View> : null}
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -space.md,
  },
  back: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    // La punta de la flecha no llega al centro de su dibujo: así se ve centrada.
    paddingRight: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
}));
