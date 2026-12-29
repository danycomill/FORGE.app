import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { radius } from './theme';
import { makeStyles } from './theme-provider';

/**
 * Las chispas de un golpe de martillo sobre la pieza. Salen todas del punto del golpe, se frenan y
 * caen, como las de verdad. Solo mueven `transform` y `opacity`.
 */
const SPARKS = Array.from({ length: 18 }, (_, index) => {
  // Repartidas en abanico hacia arriba, con largos y alcances que no se repiten a simple vista.
  const spread = (index / 17) * 200 - 190;
  const wobble = ((index * 37) % 11) - 5;
  return {
    angle: ((spread + wobble * 2) * Math.PI) / 180,
    reach: 0.55 + ((index * 53) % 45) / 100,
    length: 7 + ((index * 29) % 12),
    hot: index % 3 === 0,
  };
});

const DURATION = 620;

type SparksProps = {
  /** Cada vez que cambia, salta otra tanda. En 0 no hay ninguna. */
  strike: number;
  /** Desde dónde salen, dentro de la caja que las contiene. */
  x: number;
  y: number;
  /** Hasta dónde llegan las que van más lejos. */
  reach: number;
};

export function Sparks({ strike, x, y, reach }: SparksProps) {
  const progress = useSharedValue(1);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (strike === 0 || reduced) return;
    progress.value = 0;
    progress.value = withTiming(1, { duration: DURATION, easing: Easing.out(Easing.cubic) });
  }, [strike, reduced, progress]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', left: x, top: y }}>
        {SPARKS.map((spark, index) => (
          <Spark key={index} {...spark} reach={spark.reach * reach} progress={progress} />
        ))}
      </View>
    </View>
  );
}

type SparkProps = {
  angle: number;
  reach: number;
  length: number;
  hot: boolean;
  progress: SharedValue<number>;
};

function Spark({ angle, reach, length, hot, progress }: SparkProps) {
  const styles = useStyles();
  const style = useAnimatedStyle(() => {
    const t = progress.value;
    const fall = t * t * reach * 0.35;
    return {
      opacity: t === 1 ? 0 : 1 - t * t,
      transform: [
        { translateX: Math.cos(angle) * reach * t },
        { translateY: Math.sin(angle) * reach * t + fall },
        { rotate: `${angle}rad` },
        { scaleX: 1 - t * 0.7 },
      ],
    };
  });
  return <Animated.View style={[styles.spark, hot && styles.hot, { width: length }, style]} />;
}

const useStyles = makeStyles(({ colors }) => ({
  spark: {
    position: 'absolute',
    height: 2.5,
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
  hot: { backgroundColor: colors.amber },
}));
