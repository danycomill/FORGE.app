import { platesPerSide, type PlateKg } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut, LinearTransition, SlideInRight } from 'react-native-reanimated';

import { springs, STAGGER, timings } from './motion';
import { radius } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Alto y grosor de cada disco, respecto del alto de la barra dibujada. */
const shape: Record<PlateKg, readonly [number, number]> = {
  25: [1, 0.2],
  20: [1, 0.17],
  15: [0.86, 0.15],
  10: [0.7, 0.13],
  5: [0.54, 0.11],
  2.5: [0.42, 0.09],
  1.25: [0.32, 0.08],
};

type LoadedBarProps = {
  weightKg: number;
  height: number;
  /** Encendida: la marca más alta, o la serie que toca. */
  hot?: boolean;
};

/**
 * Un lado de la barra con los discos que hacen falta para ese peso. Si no se puede armar justo, no
 * dibuja nada: el número ya está escrito.
 */
export function LoadedBar({ weightKg, height, hot = false }: LoadedBarProps) {
  const { gradients } = useTheme();
  const styles = useStyles();
  const plates = platesPerSide(weightKg);
  if (!plates) return null;
  const seen = new Map<PlateKg, number>();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.bar, { height }]}
    >
      <View style={[styles.shaft, { height: height * 0.09 }]} />
      <View style={[styles.collar, { height: height * 0.3, width: height * 0.08 }]} />
      {plates.map((plate, index) => {
        const nth = seen.get(plate) ?? 0;
        seen.set(plate, nth + 1);
        const [tall, wide] = shape[plate];
        return (
          <Animated.View
            // El segundo disco de 20 sigue siendo el segundo aunque cambie lo demás.
            key={`${plate}-${nth}`}
            entering={SlideInRight.springify()
              .stiffness(springs.move.stiffness)
              .damping(springs.move.damping)
              .delay(index * STAGGER)}
            exiting={FadeOut.duration(timings.exit.duration)}
            layout={LinearTransition.duration(timings.enter.duration)}
            style={[styles.plate, { height: height * tall, width: height * wide }]}
          >
            <LinearGradient
              colors={
                hot ? [gradients.heat[4], gradients.heat[3], gradients.heat[1]] : gradients.disc
              }
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.shine} />
          </Animated.View>
        );
      })}
      <View style={[styles.shaft, styles.sleeve, { height: height * 0.14 }]} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 1.5, overflow: 'hidden' },
  shaft: { width: 22, borderRadius: 2, backgroundColor: colors.steel },
  sleeve: { flex: 1, maxWidth: 34, minWidth: 12, borderTopRightRadius: 4 },
  collar: { borderRadius: 2, backgroundColor: colors.steel },
  plate: { overflow: 'hidden', borderRadius: radius.cell + 1 },
  shine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: colors.border,
  },
}));
