import type { ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, space } from './theme';
import { makeStyles } from './theme-provider';

/** Alto que ocupa el tab bar flotante (barra + margen inferior), sin contar el safe area. */
const TAB_BAR_SPACE = size.tabBar + space.md;

/** Margen de abajo de una pantalla: el del sistema y, en una tab, el lugar de la barra flotante. */
export function useBottomSpace(withTabBar = false): number {
  return useSafeAreaInsets().bottom + space.lg + (withTabBar ? TAB_BAR_SPACE : 0);
}

type ScreenProps = {
  children: ReactNode;
  /** Deja lugar abajo para el tab bar flotante. */
  withTabBar?: boolean;
  /** Contenido con scroll vertical. */
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Contenedor de pantalla: fondo `bg`, margen lateral de 20 y safe areas. */
export function Screen({ children, withTabBar = true, scroll = false, style }: ScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: space.lg, paddingBottom: useBottomSpace(withTabBar) };

  // El margen de arriba va por fuera del scroll: el contenido no pasa por debajo de la hora.
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {scroll ? (
        // `handled`: con el teclado abierto, el primer toque en un botón o una opción ya cuenta. Con
        // el valor por defecto ese toque solo cerraba el teclado y había que tocar dos veces.
        <ScrollView
          contentContainerStyle={[styles.content, padding, style]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, styles.content, padding, style]}>{children}</View>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: {
    flex: 1,
    backgroundColor: t.colors.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    gap: space.md,
    paddingHorizontal: space.xl,
  },
}));
