import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { iconSize, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Vuelve atrás. Quien entró por un link no tiene a dónde volver: va a Forja. */
export const goBack = (): void => (router.canGoBack() ? router.back() : router.replace('/'));

/** Arriba de las pantallas que se abren sobre las tabs: volver y, a la derecha, sus acciones. */
export function BackLink({ right }: { right?: ReactNode }) {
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
        <ChevronLeft color={colors.text} size={iconSize.tab + space.xs} />
      </Touch>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  // La flecha queda alineada con el texto de abajo, no con el borde de su zona de toque.
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -space.md,
    marginBottom: -space.sm,
  },
  back: {
    width: size.touch,
    height: size.touch,
    justifyContent: 'center',
    marginLeft: -space.sm,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
}));
