import { LinearGradient } from 'expo-linear-gradient';
import { Play } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useRoutine } from '@/lib/routines';

import { ExerciseArt } from './exercise-art';
import { Text } from './text';
import { iconSize, radius, size, space } from './theme';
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
const ART = 212;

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
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const detail = useRoutine(routineId).data;
  const first = detail && [...detail.items].sort((a, b) => a.order - b.order)[0];
  const exercise = detail?.exercises.find(({ id }) => id === first?.exerciseId);

  return (
    <View style={[styles.card, width !== undefined && { width }]}>
      <LinearGradient colors={gradients.stage} style={StyleSheet.absoluteFill} />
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
  },
  art: { alignItems: 'center', paddingTop: space.xs },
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
