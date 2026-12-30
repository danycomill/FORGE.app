import { useIsFocused } from 'expo-router';
import { useEffect, useId, useState } from 'react';
import { StyleSheet, Vibration, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { springs } from './motion';
import { brasaColors as ink } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

export type BrasaHeat = 'cold' | 'hot' | 'molten';
export type BrasaMood = 'calm' | 'happy' | 'asleep' | 'effort' | 'worried';

type BrasaProps = {
  size: number;
  /** Su color: qué tan encendida está. */
  heat: BrasaHeat;
  mood?: BrasaMood;
  /** Cada vez que cambia, salta de alegría. */
  cheer?: number;
  /** Tocarla la hace saltar. */
  playful?: boolean;
};

/** Dibujada en una caja de 120 × 120, con los pies en y = 112. */
const BOX = 120;
const FEET = 112;
const BODY =
  'M58 8C62 24 80 28 92 42C102 53 106 64 106 74C106 97 86 112 60 112C34 112 14 97 14 74C14 58 22 48 32 40C35 47 39 49 43 47C40 32 46 18 58 8Z';

const JOY_MS = 1500;

/**
 * La brasa: la llama que mantienes viva. Su color es tu temperatura y su cara, cómo va el momento.
 * Respira, parpadea y salta. Es dibujo: lo que quiere decir va siempre escrito al lado.
 */
export function Brasa({ size, heat, mood = 'calm', cheer = 0, playful = false }: BrasaProps) {
  const styles = useStyles();
  const { gradients } = useTheme();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  // Dos brasas a la vez no pueden compartir el id del degradé.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [glow, light, mid, edge] = gradients.brasa[heat];

  const [pokes, setPokes] = useState(0);
  const leaps = cheer + pokes;
  const [seen, setSeen] = useState(leaps);
  const [joy, setJoy] = useState(false);
  if (leaps !== seen) {
    setSeen(leaps);
    setJoy(true);
  }
  const face = joy ? 'happy' : mood;

  const breath = useSharedValue(0);
  const blink = useSharedValue(1);
  const hop = useSharedValue(0);
  const [first] = useState(leaps);

  useEffect(() => {
    if (reduced || !focused) return;
    const calm = mood === 'asleep' ? 2400 : mood === 'effort' ? 620 : 1500;
    breath.value = withRepeat(
      withTiming(1, { duration: calm, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    blink.value = withRepeat(
      withSequence(
        withDelay(3300, withTiming(0.08, { duration: 80 })),
        withTiming(1, { duration: 130 }),
        withDelay(900, withTiming(0.08, { duration: 80 })),
        withTiming(1, { duration: 130 }),
      ),
      -1,
    );
    return () => {
      cancelAnimation(breath);
      cancelAnimation(blink);
      blink.value = 1;
    };
  }, [blink, breath, focused, mood, reduced]);

  useEffect(() => {
    if (leaps === first) return;
    hop.value = withSequence(
      withTiming(-0.35, { duration: 90 }),
      withTiming(1, { duration: 210, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 190, easing: Easing.in(Easing.quad) }),
      withTiming(-0.3, { duration: 70 }),
      withSpring(0, springs.pop),
    );
    const settle = setTimeout(() => setJoy(false), JOY_MS);
    return () => clearTimeout(settle);
  }, [first, hop, leaps]);

  // Se estira al subir y se aplasta al caer, siempre desde los pies.
  const body = useAnimatedStyle(() => {
    const squash = Math.min(0, hop.value) * 0.4;
    const stretch = Math.max(0, hop.value) * 0.07;
    return {
      transform: [
        { translateY: -Math.max(0, hop.value) * size * 0.3 },
        { skewX: `${(breath.value - 0.5) * 4}deg` },
        { scaleX: 1 - breath.value * 0.02 - squash * 0.7 - stretch },
        { scaleY: 1 + breath.value * 0.035 + squash + stretch },
      ],
    };
  });
  const eyes = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.value }] }));

  const drawing = (
    <Animated.View style={[styles.body, { width: size, height: size }, body]}>
      <Svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`}>
        <Defs>
          <RadialGradient id={`brasa${id}`} cx="50%" cy="78%" r="80%">
            <Stop offset="0" stopColor={glow} />
            <Stop offset="0.42" stopColor={light} />
            <Stop offset="0.85" stopColor={mid} />
            <Stop offset="1" stopColor={edge} />
          </RadialGradient>
          <ClipPath id={`silueta${id}`}>
            <Path d={BODY} />
          </ClipPath>
        </Defs>
        <Path d={BODY} fill={`url(#brasa${id})`} />
        <Path
          d="M28 60C24 66 23 72 24 78"
          fill="none"
          stroke={ink.shine}
          strokeWidth={5}
          strokeLinecap="round"
        />
        {mood === 'effort' ? (
          <G clipPath={`url(#silueta${id})`}>
            <Path d="M10 58C40 48 80 48 110 58V67C80 57 40 57 10 67Z" fill={ink.band} />
            <Path
              d="M10 62.500C40 52.500 80 52.500 110 62.500"
              fill="none"
              stroke={ink.stripe}
              strokeWidth={2.2}
            />
          </G>
        ) : null}
        <G fill={edge} fillOpacity={0.3}>
          <Ellipse cx={33} cy={85} rx={6} ry={4} />
          <Ellipse cx={87} cy={85} rx={6} ry={4} />
        </G>
        <Mouth mood={face} />
      </Svg>
      <Animated.View style={[styles.eyes, eyes]}>
        <Svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`}>
          <Eyes mood={face} />
        </Svg>
      </Animated.View>
    </Animated.View>
  );

  if (!playful) {
    return (
      <View accessible={false} importantForAccessibility="no-hide-descendants">
        {drawing}
      </View>
    );
  }
  return (
    <Touch
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      onPress={() => {
        Vibration.vibrate(14);
        setPokes((count) => count + 1);
      }}
    >
      {drawing}
    </Touch>
  );
}

const line = {
  fill: 'none',
  stroke: ink.face,
  strokeWidth: 4.2,
  strokeLinecap: 'round',
} as const;

function Eyes({ mood }: { mood: BrasaMood }) {
  if (mood === 'happy') {
    return (
      <G {...line}>
        <Path d="M37 76Q44 66 51 76" />
        <Path d="M69 76Q76 66 83 76" />
      </G>
    );
  }
  if (mood === 'asleep') {
    return (
      <G {...line}>
        <Path d="M37 74Q44 80 51 74" />
        <Path d="M69 74Q76 80 83 74" />
      </G>
    );
  }
  return (
    <>
      <G fill={ink.face}>
        <Ellipse cx={44} cy={75} rx={5.2} ry={6.8} />
        <Ellipse cx={76} cy={75} rx={5.2} ry={6.8} />
      </G>
      <G fill={ink.band}>
        <Ellipse cx={46} cy={72} rx={1.9} ry={1.9} />
        <Ellipse cx={78} cy={72} rx={1.9} ry={1.9} />
      </G>
      {mood === 'effort' ? (
        <G {...line}>
          <Path d="M37 64.500L50 67.500" />
          <Path d="M83 64.500L70 67.500" />
        </G>
      ) : mood === 'worried' ? (
        <G {...line}>
          <Path d="M37 65L48 61" />
          <Path d="M83 65L72 61" />
        </G>
      ) : null}
    </>
  );
}

function Mouth({ mood }: { mood: BrasaMood }) {
  if (mood === 'happy') {
    return (
      <>
        <Path d="M51 82H69Q69 94 60 94Q51 94 51 82Z" fill={ink.face} />
        <Path d="M54.500 91Q60 87 65.500 91Q63 94 60 94Q57 94 54.500 91Z" fill={ink.tongue} />
      </>
    );
  }
  const d = {
    calm: 'M53 85Q60 91 67 85',
    asleep: 'M56 87Q60 89 64 87',
    effort: 'M54 88L66 88',
    worried: 'M54 90Q60 85 66 90',
  }[mood];
  return <Path d={d} {...line} strokeWidth={3.6} />;
}

const useStyles = makeStyles(() => ({
  body: { transformOrigin: `50% ${(FEET / BOX) * 100}%` },
  eyes: { ...StyleSheet.absoluteFill, transformOrigin: '50% 62%' },
}));
