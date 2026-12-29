import { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Vibration,
  View,
  type ImageSourcePropType,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import frame0 from '../../assets/pieza/pieza-0.webp';
import frame1 from '../../assets/pieza/pieza-1.webp';
import frame2 from '../../assets/pieza/pieza-2.webp';
import frame3 from '../../assets/pieza/pieza-3.webp';
import frame4 from '../../assets/pieza/pieza-4.webp';
import frame5 from '../../assets/pieza/pieza-5.webp';

import { springs, timings } from './motion';
import { Sparks } from './sparks';

/**
 * La pieza: el anillo del logo, forjado en acero. Se calienta desde una punta a medida que te acercas
 * al siguiente metal, y es lo que se reconoce de FORGE. Son seis fotos del mismo anillo, de frío a
 * casi blanco; cualquier temperatura intermedia es la mezcla de dos.
 */
const frames: readonly ImageSourcePropType[] = [frame0, frame1, frame2, frame3, frame4, frame5];

type PieceFrameProps = { index: number; heat: SharedValue<number>; size: number };

function PieceFrame({ index, heat, size }: PieceFrameProps) {
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, heat.value * (frames.length - 1) - index + 1)),
  }));
  return (
    <Animated.Image
      source={frames[index]}
      accessibilityIgnoresInvertColors
      style={[styles.frame, { width: size, height: size }, index > 0 && style]}
    />
  );
}

/** La pieza con la temperatura manejada desde afuera (el final del entreno). */
export function PieceView({ heat, size }: { heat: SharedValue<number>; size: number }) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      {frames.map((_, index) => (
        <PieceFrame key={index} index={index} heat={heat} size={size} />
      ))}
    </View>
  );
}

type PieceProps = {
  /** 0 a 1: cuánto del nivel de metal lleva. */
  heat: number;
  size: number;
};

/** La pieza de Forja. Se calienta a la vista al abrir la pantalla, y si la tocas, le das un golpe. */
export function Piece({ heat, size }: PieceProps) {
  const value = useSharedValue(0);
  const scale = useSharedValue(1);
  const [strike, setStrike] = useState({ count: 0, x: 0, y: 0 });

  useEffect(() => {
    value.value = withTiming(heat, timings.heat);
  }, [heat, value]);

  const hit = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    // Es un gesto de más, sin función: un lector de pantalla no tiene que pasar por acá.
    <Pressable
      accessible={false}
      importantForAccessibility="no"
      onPress={({ nativeEvent }) => {
        setStrike(({ count }) => ({
          count: count + 1,
          x: nativeEvent.locationX,
          y: nativeEvent.locationY,
        }));
        Vibration.vibrate(14);
        scale.set(withSequence(withTiming(0.975, { duration: 60 }), withSpring(1, springs.pop)));
      }}
      style={{ width: size, height: size }}
    >
      <Animated.View pointerEvents="none" style={hit}>
        <PieceView heat={value} size={size} />
      </Animated.View>
      <Sparks strike={strike.count} x={strike.x} y={strike.y} reach={size * 0.32} />
    </Pressable>
  );
}

/** Sin movimiento: para listas y para lo que se exporta como imagen. */
export function StillPiece({ heat, size }: { heat: number; size: number }) {
  const at = Math.min(1, Math.max(0, heat)) * (frames.length - 1);
  const base = Math.floor(at);
  return (
    <View style={{ width: size, height: size }}>
      {[base, base + 1].map((index) => {
        const source = frames[index];
        const opacity = index === base ? 1 : at - base;
        if (!source || opacity === 0) return null;
        return (
          <Image
            key={index}
            source={source}
            accessibilityIgnoresInvertColors
            style={[styles.frame, { width: size, height: size, opacity }]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ frame: { position: 'absolute' } });
