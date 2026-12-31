import { useAthleteSex } from '@/lib/athlete';
import type { Equipment } from '@forge/shared';
import { useEffect } from 'react';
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

/** Un ejercicio de un vistazo, con el atleta elegido. Su nombre va siempre al lado. */
export function ExerciseArt({ exercise, size, moving = false, bare = false }: ExerciseArtProps) {
  const styles = useStyles();
  const reduced = useReducedMotion();
  const sex = useAthleteSex() ?? 'male';
  const drawn = exerciseDrawings[exercise.slug];
  const box = { width: size, height: size };
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, !bare && styles.steel, box]}
    >
      {drawn && moving && !reduced ? (
        <Moving key={exercise.slug + sex} sheet={drawn[sex]} drawn={drawn} size={size} />
      ) : drawn ? (
        <Image
          source={drawn[sex]}
          resizeMode="stretch"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size * drawn.columns,
            height: size * drawn.rows,
          }}
        />
      ) : (
        <Image
          source={equipment[exercise.equipment]}
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          // El ejercicio que no está en el catálogo dibujado muestra su equipo.
          style={{ width: size * 0.84, height: size * 0.84 }}
        />
      )}
    </View>
  );
}

function Moving({
  drawn: { columns, rows, cycle },
  sheet,
  size,
}: {
  drawn: ExerciseDrawing;
  sheet: ImageSourcePropType;
  size: number;
}) {
  const frames = columns * rows;
  const time = useSharedValue(0);

  useEffect(() => {
    time.value = withRepeat(
      withTiming(1, { duration: cycle ? drawing.cycle : drawing.rep, easing: Easing.linear }),
      -1,
    );
  }, [time, cycle]);

  // La hoja se corre por detrás de la ventana, cuadro a cuadro. Al ir y volver no repite los extremos.
  const steps = cycle ? frames : frames * 2 - 2;
  const frame = useAnimatedStyle(() => {
    const step = Math.floor(time.value * steps) % steps;
    const index = step < frames ? step : steps - step;
    return {
      transform: [
        { translateX: -(index % columns) * size },
        { translateY: -Math.floor(index / columns) * size },
      ],
    };
  });
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Animated.Image
        source={sheet}

        accessibilityIgnoresInvertColors
        resizeMode="stretch"
        style={[
          { position: 'absolute', left: 0, top: 0, width: size * columns, height: size * rows },
          frame,
        ]}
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
