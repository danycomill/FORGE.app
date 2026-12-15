import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { Text } from './text';
import { size as sizes, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Grados del arco: ~270°, abierto abajo (docs/16 §6). */
const ARC_DEGREES = 270;

type RingGaugeProps = {
  /** 0 a 1: avance hacia el nivel siguiente. */
  progress: number;
  value: string;
  eyebrow?: string;
  caption?: string;
  /** Etiquetas en los extremos del arco ("ACERO" / "TITANIO"). */
  fromLabel?: string;
  toLabel?: string;
  size?: number;
  stroke?: number;
};

/**
 * Anillo de racha: arco de 270° con `gradientRing`, perilla blanca en el progreso y el número
 * `hero` en el centro. El progreso anima con Reanimated.
 */
export function RingGauge({
  progress,
  value,
  eyebrow,
  caption,
  fromLabel,
  toLabel,
  size = sizes.ring,
  stroke = sizes.ringStroke,
}: RingGaugeProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const gradientId = `ring-${useId().replace(/:/g, '')}`;

  const r = (size - stroke) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  const arcLength = (circumference * ARC_DEGREES) / 360;
  // El arco empieza abajo a la izquierda: 90° (abajo) + la mitad del hueco de 90°.
  const rotation = 90 + (360 - ARC_DEGREES) / 2;

  const animated = useSharedValue(0);
  useEffect(() => {
    animated.value = withTiming(Math.min(1, Math.max(0, progress)), {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, animated]);

  const progressProps = useAnimatedProps(() => ({
    strokeDashoffset: arcLength * (1 - animated.value),
  }));
  const knobProps = useAnimatedProps(() => {
    const angle = ((rotation + ARC_DEGREES * animated.value) * Math.PI) / 180;
    return { cx: c + r * Math.cos(angle), cy: c + r * Math.sin(angle) };
  });

  const stops = gradients.ring;

  return (
    <View style={[styles.root, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
            {stops.map((color, index) => (
              <Stop key={color} offset={index / (stops.length - 1)} stopColor={color} />
            ))}
          </LinearGradient>
        </Defs>
        <Circle
          cx={c}
          cy={c}
          r={r}
          stroke={colors.track}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${arcLength} ${circumference}`}
          transform={`rotate(${rotation} ${c} ${c})`}
        />
        <AnimatedCircle
          cx={c}
          cy={c}
          r={r}
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${arcLength} ${circumference}`}
          transform={`rotate(${rotation} ${c} ${c})`}
          animatedProps={progressProps}
        />
        <AnimatedCircle
          r={stroke / 2 + 3}
          fill={colors.knob}
          stroke={colors.bg}
          strokeWidth={2}
          animatedProps={knobProps}
        />
      </Svg>

      <View style={styles.center} pointerEvents="none">
        {eyebrow ? (
          <Text variant="label" tone="amber">
            {eyebrow}
          </Text>
        ) : null}
        <Text variant="hero" adjustsFontSizeToFit numberOfLines={1}>
          {value}
        </Text>
        {caption ? <Text tone="secondary">{caption}</Text> : null}
      </View>

      {fromLabel || toLabel ? (
        <View style={styles.ends} pointerEvents="none">
          <Text variant="label" tone="tertiary">
            {fromLabel}
          </Text>
          <Text variant="label" tone="tertiary">
            {toLabel}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  root: { alignSelf: 'center' },
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxxl,
  },
  ends: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.sm,
  },
}));
