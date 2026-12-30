import { LinearGradient } from 'expo-linear-gradient';
import { Play } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useRoutine } from '@/lib/routines';

import { stageOf, Studio } from './post-media';
import { Text } from './text';
import { coverColors, iconSize, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

type RoutineHeroProps = {
  routineId: string;
  title: string;
  /** "4 ejercicios · Publicada". */
  subtitle: string;
  /** Sin ancho ocupa todo el que haya. */
  width?: number;
  /** Abre la rutina. Sin esto el toque pasa de largo: en el feed es de la publicación. */
  onPress?: () => void;
  onStart: () => void;
  starting: boolean;
};

const HEIGHT = 320;

/** Una rutina para salir a hacerla: la misma portada que en Social, y el botón que la empieza. */
export function RoutineHero({
  routineId,
  title,
  subtitle,
  width,
  onPress,
  onStart,
  starting,
}: RoutineHeroProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [measured, setMeasured] = useState(0);
  const detail = useRoutine(routineId).data;
  const first = detail && [...detail.items].sort((a, b) => a.order - b.order)[0];
  const exercise = detail?.exercises.find(({ id }) => id === first?.exerciseId);

  return (
    <View
      onLayout={({ nativeEvent }) => setMeasured(nativeEvent.layout.width)}
      style={[styles.card, width !== undefined && { width }]}
    >
      <Touch
        sink="row"
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${subtitle}`}
        pointerEvents={onPress ? 'auto' : 'none'}
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      >
        {measured > 0 ? (
          <Studio
            stage={stageOf(exercise?.muscleGroup)}
            exercise={exercise}
            moving
            width={measured}
            height={HEIGHT}
          />
        ) : null}
        <LinearGradient colors={coverColors.scrim} style={styles.scrim} />
        <View style={styles.text}>
          <Text variant="name" numberOfLines={2} style={styles.ink}>
            {title}
          </Text>
          <Text variant="bodySm" numberOfLines={1} style={styles.inkSoft}>
            {subtitle}
          </Text>
        </View>
      </Touch>
      <Touch
        accessibilityRole="button"
        accessibilityLabel={`Empezar ${title}`}
        disabled={starting}
        onPress={onStart}
        style={styles.play}
      >
        {starting ? (
          <ActivityIndicator color={colors.onHeat} />
        ) : (
          <Play color={colors.onHeat} fill={colors.onHeat} size={iconSize.button} />
        )}
      </Touch>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    height: HEIGHT,
    overflow: 'hidden',
    borderRadius: radius.surface,
    backgroundColor: coverColors.stages.graphite[1],
  },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: HEIGHT * 0.45 },
  ink: { color: coverColors.ink },
  inkSoft: { color: coverColors.inkSoft },
  text: {
    position: 'absolute',
    left: space.xl,
    right: space.xl + size.cta + space.sm,
    bottom: space.xl,
    gap: 2,
  },
  play: {
    position: 'absolute',
    right: space.lg,
    bottom: space.lg,
    width: size.cta,
    height: size.cta,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
}));
