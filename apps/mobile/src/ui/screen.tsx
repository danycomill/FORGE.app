import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, size, space } from './theme';

/** Alto que ocupa el tab bar flotante (barra + margen inferior), sin contar el safe area. */
const TAB_BAR_SPACE = size.tabBar + space.md;

type ScreenProps = {
  children: ReactNode;
  /** Deja lugar abajo para el tab bar flotante. */
  withTabBar?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Contenedor de pantalla: fondo `bg`, margen lateral de 16 y safe areas. */
export function Screen({ children, withTabBar = true, style }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + space.lg + (withTabBar ? TAB_BAR_SPACE : 0);

  return (
    <View
      style={[styles.root, { paddingTop: insets.top + space.lg, paddingBottom: bottom }, style]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: space.md,
    paddingHorizontal: space.lg,
    backgroundColor: colors.bg,
  },
});
