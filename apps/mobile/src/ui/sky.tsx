import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { SkyName } from './theme';
import { useTheme } from './theme-provider';

type SkyProps = {
  name?: SkyName;
  /** Con el scroll, el cielo se queda atrás. */
  scrollY?: SharedValue<number>;
};

/** El color de arriba de una pantalla, que se funde con el fondo: dice dónde estás y cómo vas. */
export function Sky({ name = 'plain', scrollY }: SkyProps) {
  const { gradients } = useTheme();
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateY: scrollY ? -Math.max(0, scrollY.value) * 0.7 : 0 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.sky, { height: name === 'plain' ? SHORT : TALL }, drift]}
    >
      <LinearGradient colors={gradients.skies[name]} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/** Un degradado que separa lo que queda fijo abajo de la lista que pasa por detrás. */
export function BottomFade({ height }: { height: number }) {
  const { gradients } = useTheme();
  return (
    <View pointerEvents="none" style={[styles.fade, { height }]}>
      <LinearGradient colors={gradients.fade} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const TALL = 520;
const SHORT = 260;

const styles = StyleSheet.create({
  sky: { position: 'absolute', top: 0, left: 0, right: 0 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
