import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from './theme-provider';

type LightProps = {
  /** 0 a 1: cuánto fuego hay cerca. En 0, solo la luz fría del taller. */
  glow?: number;
  /** Con el scroll, la luz se queda atrás. */
  scrollY?: SharedValue<number>;
};

/**
 * La luz del taller: entra fría por arriba y, si hay fuego, tibia desde la pieza. Le da fondo a la
 * pantalla sin ninguna caja. El fuego respira despacio.
 */
export function Light({ glow = 0, scrollY }: LightProps) {
  const { gradients } = useTheme();
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateY: scrollY ? -Math.max(0, scrollY.value) * 0.5 : 0 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.light, drift]}>
      <LinearGradient colors={gradients.light} style={StyleSheet.absoluteFill} />
      {glow > 0 ? <Glow strength={glow} /> : null}
    </Animated.View>
  );
}

function Glow({ strength }: { strength: number }) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();
  const breath = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    breath.value = withRepeat(
      withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [breath, reduced]);

  const peak = scheme === 'dark' ? 0.5 : 0.42;
  const style = useAnimatedStyle(() => ({
    opacity: strength * peak * (0.78 + breath.value * 0.22),
    transform: [{ scale: 0.96 + breath.value * 0.06 }],
  }));

  return (
    <Animated.View style={[styles.glow, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.heat} stopOpacity={1} />
            <Stop offset="0.45" stopColor={colors.heat} stopOpacity={0.34} />
            <Stop offset="1" stopColor={colors.heat} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#glow)" />
      </Svg>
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

const styles = StyleSheet.create({
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: 560 },
  glow: { position: 'absolute', top: -170, right: -240, width: 760, height: 760 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
