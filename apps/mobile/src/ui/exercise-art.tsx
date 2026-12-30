import type { Equipment } from '@forge/shared';
import { useEffect, useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { exerciseDrawings, type ExerciseDrawing } from '@/lib/exercise-drawings';

import band from '../../assets/equipo/band.webp';
import barbell from '../../assets/equipo/barbell.webp';
import bodyweight from '../../assets/equipo/bodyweight.webp';
import cable from '../../assets/equipo/cable.webp';
import dumbbell from '../../assets/equipo/dumbbell.webp';
import kettlebell from '../../assets/equipo/kettlebell.webp';
import machine from '../../assets/equipo/machine.webp';
import other from '../../assets/equipo/other.webp';

import { drawing } from './motion';
import { radius } from './theme';
import { makeStyles } from './theme-provider';

const equipment: Record<Equipment, ImageSourcePropType> = {
  barbell,
  dumbbell,
  machine,
  cable,
  kettlebell,
  bodyweight,
  band,
  other,
};

type ExerciseArtProps = {
  exercise: { slug: string; equipment: Equipment };
  size: number;
  /** Muestra cómo se hace, en vez de una pose quieta. */
  moving?: boolean;
  /** Sin placa detrás: la figura va directo sobre la pantalla. */
  bare?: boolean;
};

/** Un ejercicio de un vistazo, con el músculo que trabaja al rojo. Su nombre va siempre al lado. */
export function ExerciseArt({ exercise, size, moving = false, bare = false }: ExerciseArtProps) {
  const styles = useStyles();
  const reduced = useReducedMotion();
  const drawn = exerciseDrawings[exercise.slug];
  const box = { width: size, height: size };
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, !bare && styles.steel, box]}
    >
      {drawn && moving && !reduced ? (
        <Moving key={exercise.slug} drawn={drawn} size={size} />
      ) : (
        <Image
          source={drawn ? drawn.still : equipment[exercise.equipment]}
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          // El ejercicio que no está en el catálogo dibujado muestra su equipo.
          style={drawn ? box : { width: size * 0.84, height: size * 0.84 }}
        />
      )}
    </View>
  );
}

const COLUMNS = 5;
const ROWS = 4;
const FRAMES = COLUMNS * ROWS;

function Moving({
  drawn: { sheet, still, cycle },
  size,
}: {
  drawn: ExerciseDrawing;
  size: number;
}) {
  const time = useSharedValue(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    time.value = withRepeat(
      withTiming(1, { duration: cycle ? drawing.cycle : drawing.rep, easing: Easing.linear }),
      -1,
    );
  }, [time, cycle]);

  // La hoja se corre por detrás de la ventana, cuadro a cuadro. Al ir y volver no repite los extremos.
  const steps = cycle ? FRAMES : FRAMES * 2 - 2;
  const frame = useAnimatedStyle(() => {
    const step = Math.floor(time.value * steps) % steps;
    const index = step < FRAMES ? step : steps - step;
    return {
      transform: [
        { translateX: -(index % COLUMNS) * size },
        { translateY: -Math.floor(index / COLUMNS) * size },
      ],
    };
  });
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      {/* La hoja pesa más que la pose: hasta que llega, la figura ya está ahí. */}
      {loaded ? null : (
        <Image
          source={still}
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          style={{ position: 'absolute', width: size, height: size }}
        />
      )}
      <Animated.Image
        source={sheet}
        onLoad={() => setLoaded(true)}
        accessibilityIgnoresInvertColors
        resizeMode="stretch"
        style={[{ width: size * COLUMNS, height: size * ROWS }, frame]}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.control,
  },
  steel: { backgroundColor: colors.control },
}));
