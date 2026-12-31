import { LinearGradient } from 'expo-linear-gradient';
import type { MuscleGroup } from '@forge/shared';
import { Play } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useRoutine } from '@/lib/routines';

import type { Paper } from './drawing';
import { ExerciseArt } from './exercise-art';
import { Text } from './text';
import { iconSize, radius, shadow, size, space } from './theme';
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

const HEIGHT = 300;
/** El color de fondo dice qué se entrena: así las rutinas se distinguen de un vistazo. */
const papers: Record<MuscleGroup, Paper> = {
  chest: 'paperRed',
  shoulders: 'paperYellow',
  triceps: 'paperRed',
  back: 'paperBlue',
  biceps: 'paperBlue',
  forearms: 'paperBlue',
  quads: 'paperGreen',
  hamstrings: 'paperGreen',
  glutes: 'paperGreen',
  calves: 'paperGreen',
  core: 'paperYellow',
  full_body: 'paperYellow',
  cardio: 'paperRed',
};
const STAGE = 208;
const ART = 200;

/** Una rutina para salir a hacerla: su primer ejercicio en movimiento y el botón que la empieza. */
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
  const detail = useRoutine(routineId).data;
  const first = detail && [...detail.items].sort((a, b) => a.order - b.order)[0];
  const exercise = detail?.exercises.find(({ id }) => id === first?.exerciseId);

  const paper = exercise ? papers[exercise.muscleGroup] : 'paperRed';

  return (
    <View style={[styles.card, width !== undefined && { width }]}>
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={[colors[paper], colors.surface, colors[paper]]}
        style={styles.stage}
      />
      <Touch
        sink="row"
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${subtitle}`}
        pointerEvents={onPress ? 'auto' : 'none'}
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      >
        <View style={styles.art}>
          {exercise ? <ExerciseArt exercise={exercise} size={ART} moving bare /> : null}
        </View>
        <View style={styles.text}>
          <Text variant="name" numberOfLines={2}>
            {title}
          </Text>
          <Text variant="bodySm" tone="secondary" numberOfLines={1}>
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
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  stage: { position: 'absolute', top: 0, left: 0, right: 0, height: STAGE },
  art: { height: STAGE, alignItems: 'center', justifyContent: 'flex-end' },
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
    borderRadius: radius.control,
    backgroundColor: colors.heat,
  },
}));
