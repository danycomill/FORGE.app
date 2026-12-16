import type { ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, space } from './theme';
import { makeStyles } from './theme-provider';

/** Alto que ocupa el tab bar flotante (barra + margen inferior), sin contar el safe area. */
const TAB_BAR_SPACE = size.tabBar + space.md;

type ScreenProps = {
  children: ReactNode;
  /** Deja lugar abajo para el tab bar flotante. */
  withTabBar?: boolean;
  /** Contenido con scroll vertical. */
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Contenedor de pantalla: fondo `bg`, margen lateral de 16 y safe areas. */
export function Screen({ children, withTabBar = true, scroll = false, style }: ScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + space.lg,
    paddingBottom: insets.bottom + space.lg + (withTabBar ? TAB_BAR_SPACE : 0),
  };

  if (scroll) {
    // `handled`: con el teclado abierto, el primer toque en un botón o una opción ya cuenta. Con el
    // valor por defecto ese toque solo cerraba el teclado y había que tocar dos veces.
    return (
      <ScrollView
        style={styles.root}
        contentContainerStyle={[styles.content, padding, style]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    );
  }

  return <View style={[styles.root, styles.content, padding, style]}>{children}</View>;
}

const useStyles = makeStyles((t) => ({
  root: {
    flex: 1,
    backgroundColor: t.colors.bg,
  },
  content: {
    gap: space.md,
    paddingHorizontal: space.lg,
  },
}));
