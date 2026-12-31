import art_wave from '../../assets/forge/wave.png';
import art_lift from '../../assets/forge/lift.png';
import art_sad from '../../assets/forge/sad.png';
import art_sleep from '../../assets/forge/sleep.png';
import art_winner from '../../assets/forge/winner.png';
import art_chef from '../../assets/forge/chef.png';
import art_molten from '../../assets/forge/molten.png';
import art_cool from '../../assets/forge/cool.png';
import art_clap from '../../assets/forge/clap.png';
import art_run from '../../assets/forge/run.png';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Vibration, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { springs } from './motion';
import { makeStyles } from './theme-provider';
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
  pose?: 'run' | 'chef';
  /** Tocarla la hace saltar. */
  playful?: boolean;
};

/** Dibujada en una caja de 120 × 120, con los pies en y = 112. */
const BOX = 120;
const FEET = 112;
const poses = {
  wave: art_wave,
  lift: art_lift,
  sad: art_sad,
  sleep: art_sleep,
  winner: art_winner,
  chef: art_chef,
  molten: art_molten,
  cool: art_cool,
  clap: art_clap,
  run: art_run,
};
function illustration(heat: BrasaHeat, face: BrasaMood, joy: boolean, pose: BrasaProps['pose']) {
  if (joy) return poses.clap;
  if (face === 'worried') return poses.sad;
  if (heat === 'cold') return poses.cool;
  if (face === 'asleep') return poses.sleep;
  if (pose === 'chef') return poses.chef;
  if (heat === 'molten') return poses.molten;
  if (pose === 'run') return poses.run;
  if (face === 'effort') return poses.lift;
  return face === 'happy' ? poses.winner : poses.wave;
}
const JOY_MS = 1500;

/**
 * La brasa: la llama que mantienes viva. Su color es tu temperatura y su cara, cómo va el momento.
 * Respira y salta. Es dibujo: lo que quiere decir va siempre escrito al lado.
 */
export function Brasa({ size, heat, mood = 'calm', cheer = 0, pose, playful = false }: BrasaProps) {
  const styles = useStyles();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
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
    return () => {
      cancelAnimation(breath);
    };
  }, [breath, focused, mood, reduced]);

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
  const source = illustration(heat, face, joy, pose);
  const drawing = (
    <Animated.View style={[styles.body, { width: size, height: size }, body]}>
      <Image resizeMode="contain" source={source} style={{ width: size, height: size }} />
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

const useStyles = makeStyles(() => ({
  body: { transformOrigin: `50% ${(FEET / BOX) * 100}%` },
}));
