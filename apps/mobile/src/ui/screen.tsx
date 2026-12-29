import type { ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, space } from './theme';
import { makeStyles } from './theme-provider';

/** Margen de abajo de una pantalla: el del sistema y, en una tab, el lugar de la barra. */
export function useBottomSpace(withTabBar = false): number {
  return useSafeAreaInsets().bottom + space.lg + (withTabBar ? size.tabBar : 0);
}

type ScreenProps = {
  children: ReactNode;
  /** Deja lugar abajo para la barra de tabs. */
  withTabBar?: boolean;
  /** Contenido con scroll vertical. */
  scroll?: boolean;
  /** Fijo arriba: no se mueve con el scroll. */
  header?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Contenedor de pantalla: fondo `bg`, margen lateral de 20 y safe areas. */
export function Screen({
  children,
  withTabBar = true,
  scroll = false,
  header,
  style,
}: ScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: space.lg, paddingBottom: useBottomSpace(withTabBar) };

  // El margen de arriba va por fuera del scroll: el contenido no pasa por debajo de la hora.
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {header}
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
    gap: space.lg,
    paddingHorizontal: space.xl,
  },
}));
