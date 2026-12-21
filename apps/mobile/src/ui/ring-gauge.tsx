import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { Skeleton } from './feedback';
import { Text } from './text';
import { size as sizes, space, type } from './theme';
import { makeStyles, useTheme } from './theme-provider';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Grados del arco: ~270°, abierto abajo (docs/16 §6). */
const ARC_DEGREES = 270;
/** Dónde empieza: abajo a la izquierda. En SVG, 0° es a la derecha y crece en sentido horario. */
const ARC_START = 90 + (360 - ARC_DEGREES) / 2;
/** En qué parte del arco va cada color de `gradients.ring` (docs/16 §2). */
const COLOR_AT = [0, 0.3, 0.5, 0.66, 0.8] as const;
/** Opacidad del brillo según la distancia al centro, de 0 a 1. */
const GLOW = [
  [0, 1],
  [0.22, 0.8],
  [0.45, 0.39],
  [0.6, 0.2],
  [0.85, 0.05],
  [1, 0],
] as const;
/** Radio de la perilla y del borde que la separa del arco. */
const KNOB = 8;
const KNOB_BORDER = 4;
/** El anillo no crece con la letra del sistema: sus textos crecen hasta donde entran. */
const MAX_FONT_SCALE = 1.2;

/** Punto del arco para un avance de 0 a 1. */
function pointAt(center: number, r: number, progress: number) {
  const angle = ((ARC_START + ARC_DEGREES * progress) * Math.PI) / 180;
  return { x: center + r * Math.cos(angle), y: center + r * Math.sin(angle) };
}

/** Tramo del arco entre dos avances. Si `to` es menor que `from`, lo recorre al revés. */
function arcPath(center: number, r: number, from: number, to: number): string {
  const start = pointAt(center, r, from);
  const end = pointAt(center, r, to);
  const large = Math.abs(to - from) * ARC_DEGREES > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} ${to > from ? 1 : 0} ${end.x} ${end.y}`;
}

type RingGaugeProps = {
  /** 0 a 1: avance hacia el nivel siguiente. */
  progress?: number;
  value?: string;
  eyebrow?: string;
  caption?: string;
  /** Etiquetas en los extremos del arco ("ACERO" / "TITANIO"). */
  fromLabel?: string;
  toLabel?: string;
  /** Mientras llegan los datos: la pista vacía y un bloque que late en lugar del número. */
  loading?: boolean;
  size?: number;
  stroke?: number;
};

/**
 * Anillo de racha: arco de 270° con `gradients.ring`, perilla en el progreso, brillo detrás y el
 * número `hero` en el centro. El progreso anima con Reanimated.
 */
export function RingGauge({
  progress = 0,
  value,
  eyebrow,
  caption,
  fromLabel,
  toLabel,
  loading = false,
  size = sizes.ring,
  stroke = sizes.ringStroke,
}: RingGaugeProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const id = `ring-${useId().replace(/:/g, '')}`;

  const c = size / 2;
  const r = (size - stroke) / 2;
  const arcLength = (2 * Math.PI * r * ARC_DEGREES) / 360;
  // Abajo de las puntas no hay arco: el dibujo termina donde entra la perilla en un extremo.
  const height = Math.ceil(pointAt(c, r, 0).y + KNOB + KNOB_BORDER);
  // La perilla es más ancha que el trazo: sin este margen se corta arriba y a los costados.
  const bleed = KNOB + KNOB_BORDER - stroke / 2;
  const glow = size * 1.3;

  const animated = useSharedValue(0);
  useEffect(() => {
    animated.value = withTiming(Math.min(1, Math.max(0, progress)), {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, animated]);

  const trackProps = useAnimatedProps(() => ({ strokeDashoffset: arcLength * animated.value }));
  const knobProps = useAnimatedProps(() => {
    const angle = ((ARC_START + ARC_DEGREES * animated.value) * Math.PI) / 180;
    return { cx: c + r * Math.cos(angle), cy: c + r * Math.sin(angle) };
  });

  return (
    <View accessible style={[styles.root, { width: size }]}>
      <Svg
        width={glow}
        height={glow}
        style={[styles.glow, { top: (size - glow) / 2, left: (size - glow) / 2 }]}
      >
        <Defs>
          <RadialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
            {GLOW.map(([offset, opacity]) => (
              <Stop
                key={offset}
                offset={offset}
                stopColor={colors.ringGlow}
                stopOpacity={opacity}
              />
            ))}
          </RadialGradient>
        </Defs>
        <Circle cx={glow / 2} cy={glow / 2} r={glow / 2} fill={`url(#${id}-glow)`} />
      </Svg>

      <Svg
        width={size + bleed * 2}
        height={height + bleed}
        viewBox={`${-bleed} ${-bleed} ${size + bleed * 2} ${height + bleed}`}
        style={{ marginTop: -bleed, marginHorizontal: -bleed }}
      >
        {/* SVG no tiene degradé a lo largo de un arco: va por tramos, uno entre cada par de colores.
            Cada tramo pisa apenas al siguiente para que no se vea la unión. */}
        <Defs>
          {COLOR_AT.map((from, index) => {
            const start = pointAt(c, r, from);
            const end = pointAt(c, r, COLOR_AT[index + 1] ?? 1);
            const color = gradients.ring[index];
            return (
              <LinearGradient
                key={from}
                id={`${id}-${index}`}
                gradientUnits="userSpaceOnUse"
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
              >
                <Stop offset={0} stopColor={color} />
                <Stop offset={1} stopColor={gradients.ring[index + 1] ?? color} />
              </LinearGradient>
            );
          })}
        </Defs>
        {COLOR_AT.map((from, index) => (
          <Path
            key={from}
            d={arcPath(c, r, from, Math.min(1, (COLOR_AT[index + 1] ?? 1) + 0.004))}
            stroke={`url(#${id}-${index})`}
            strokeWidth={stroke}
            fill="none"
          />
        ))}
        {/* La pista tapa lo que falta: arranca en el final del arco y se acorta al avanzar. Va medio
            punto más ancha por lado para que no asome el color de abajo. */}
        <AnimatedPath
          d={arcPath(c, r, 1, 0)}
          stroke={colors.track}
          strokeWidth={stroke + 1}
          strokeDasharray={`${arcLength} ${arcLength}`}
          fill="none"
          animatedProps={trackProps}
        />
        {loading ? null : (
          <AnimatedCircle
            r={KNOB + KNOB_BORDER / 2}
            fill={colors.knob}
            stroke={colors.bg}
            strokeWidth={KNOB_BORDER}
            animatedProps={knobProps}
          />
        )}
      </Svg>

      <View style={[styles.center, { height: size }]} pointerEvents="none">
        {eyebrow ? (
          <Text
            variant="label"
            tone="amber"
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={styles.eyebrow}
          >
            {eyebrow}
          </Text>
        ) : null}
        {loading ? (
          <View style={styles.loading}>
            <Skeleton width={size / 2} height={size / 4} />
          </View>
        ) : (
          <Text variant="hero" adjustsFontSizeToFit numberOfLines={1}>
            {value}
          </Text>
        )}
        {caption ? (
          <Text tone="secondary" maxFontSizeMultiplier={MAX_FONT_SCALE}>
            {caption}
          </Text>
        ) : null}
      </View>

      <View style={styles.ends}>
        <Text variant="label" tone="tertiary" maxFontSizeMultiplier={MAX_FONT_SCALE}>
          {fromLabel}
        </Text>
        <Text variant="label" tone="tertiary" maxFontSizeMultiplier={MAX_FONT_SCALE}>
          {toLabel}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  root: { alignSelf: 'center' },
  glow: { position: 'absolute' },
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxxl,
    // El hueco del arco está abajo: el texto se ve centrado un poco más arriba del medio.
    paddingBottom: space.lg,
  },
  eyebrow: { letterSpacing: 2.4 },
  loading: { height: type.hero.lineHeight, justifyContent: 'center' },
  ends: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.xxxl,
  },
}));
