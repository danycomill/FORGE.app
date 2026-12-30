import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Light } from './light';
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
  /** 0 a 1: cuánto fuego hay en esta pantalla. */
  glow?: number;
  /** Sin la luz de arriba: para la que empieza con un mapa, que se apaga en el color del fondo. */
  unlit?: boolean;
  /** Para mover algo con el scroll. */
  scrollY?: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
};

/** Contenedor de pantalla: la luz del taller, margen lateral de 20 y safe areas. */
export function Screen({
  children,
  withTabBar = true,
  scroll = false,
  header,
  glow,
  unlit = false,
  scrollY,
  style,
}: ScreenProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: space.lg, paddingBottom: useBottomSpace(withTabBar) };
  const own = useSharedValue(0);
  const offset = scrollY ?? own;
  const onScroll = useAnimatedScrollHandler((event) => {
    offset.value = event.contentOffset.y;
  });

  // El margen de arriba va por fuera del scroll: el contenido no pasa por debajo de la hora.
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {unlit ? null : <Light glow={glow} scrollY={offset} />}
      {header}
      {scroll ? (
        // `handled`: con el teclado abierto, el primer toque en un botón o una opción ya cuenta. Con
        // el valor por defecto ese toque solo cerraba el teclado y había que tocar dos veces.
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[styles.content, padding, style]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </Animated.ScrollView>
      ) : (
        <View style={[styles.flex, styles.content, padding, style]}>{children}</View>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: {
    flex: 1,
    overflow: 'hidden',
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
