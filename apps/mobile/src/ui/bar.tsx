import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { STAGGER, timings } from './motion';
import { radius } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type BarProps = {
  /** 0 a 1. */
  share: number;
  /** Su lugar en la lista: cada una arranca después de la anterior. */
  order?: number;
  height?: number;
  /** Fría: para lo que no es tuyo o ya pasó. */
  cold?: boolean;
};

/** Una barra de metal que se calienta hasta su medida. Solo dibujo: el número va escrito al lado. */
export function Bar({ share, order = 0, height = 6, cold = false }: BarProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = withDelay(
      order * STAGGER,
      withTiming(Math.min(1, Math.max(0, share)), timings.fill),
    );
  }, [share, order, value]);
  // Se corre en vez de estirarse: así la punta redonda no se deforma.
  const fill = useAnimatedStyle(() => ({
    transform: [{ translateX: `${(value.value - 1) * 100}%` }],
  }));
  return (
    <View style={[styles.track, { height }]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.fill, fill]}>
        <LinearGradient
          colors={
            cold
              ? [colors.textTertiary, colors.textTertiary]
              : [gradients.heat[2], gradients.heat[3], gradients.heat[4]]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  track: { overflow: 'hidden', borderRadius: radius.pill, backgroundColor: colors.track },
  fill: { overflow: 'hidden', borderRadius: radius.pill },
}));
