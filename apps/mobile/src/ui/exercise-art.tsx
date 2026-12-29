import type { Equipment } from '@forge/shared';
import { useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { exerciseMedia, hasExerciseMedia, MEDIA_CREDIT } from '@/lib/exercise-media';

import band from '../../assets/equipo/band.webp';
import barbell from '../../assets/equipo/barbell.webp';
import bodyweight from '../../assets/equipo/bodyweight.webp';
import cable from '../../assets/equipo/cable.webp';
import dumbbell from '../../assets/equipo/dumbbell.webp';
import kettlebell from '../../assets/equipo/kettlebell.webp';
import machine from '../../assets/equipo/machine.webp';
import other from '../../assets/equipo/other.webp';

import { Text } from './text';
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
};

/** Un ejercicio de un vistazo. Es dibujo: su nombre va siempre escrito al lado. */
export function ExerciseArt({ exercise, size, moving = false }: ExerciseArtProps) {
  const styles = useStyles();
  const reduced = useReducedMotion();
  const media = exerciseMedia(exercise.slug);
  // El dibujo que no se pudo cargar: va el equipo, no un cuadro vacío.
  const [failed, setFailed] = useState<string | null>(null);
  const uri = media && (moving && !reduced ? media.moving : media.still);
  const box = { width: size, height: size };
  const drawn = uri && uri !== failed;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, drawn ? styles.paper : styles.steel, box]}
    >
      <Image
        source={drawn ? { uri } : equipment[exercise.equipment]}
        accessibilityIgnoresInvertColors
        resizeMode="contain"
        onError={() => setFailed(uri)}
        // Los dibujos vienen sobre blanco: multiplicados, el blanco toma el color de la placa.
        style={drawn ? [box, styles.ink] : { width: size * 0.84, height: size * 0.84 }}
      />
    </View>
  );
}

/** De quién son los dibujos: va cerca, en toda pantalla que muestre alguno. */
export function ArtCredit() {
  if (!hasExerciseMedia) return null;
  return (
    <Text variant="tab" tone="tertiary">
      {MEDIA_CREDIT}
    </Text>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.control,
  },
  paper: { backgroundColor: colors.paper },
  steel: { backgroundColor: colors.anvil },
  ink: { mixBlendMode: 'multiply' },
}));
