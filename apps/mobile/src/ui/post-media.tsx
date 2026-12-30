import type { Exercise, MuscleGroup, MuscleSets } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { useId, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';

import { BodyMap } from './body-map';
import { ExerciseArt } from './exercise-art';
import { Text } from './text';
import { coverColors, radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/**
 * Lo que se ve de una publicación, de borde a borde: su foto o, si no tiene, una portada con el
 * ejercicio principal. Al deslizar aparecen los ejercicios y los músculos (docs/16 §6).
 */

/** El ejercicio, para dibujarlo. Sin el catálogo cargado va solo el fondo. */
export type Drawn = Pick<Exercise, 'slug' | 'equipment'>;
export type CoverStage = keyof typeof coverColors.stages;

const MAX_HEIGHT = 640;

/** Un poco más alta que ancha: deja ver el nombre de arriba y las chispas de abajo. */
export function useMediaSize(): { width: number; height: number } {
  const { width } = useWindowDimensions();
  return { width, height: Math.min(Math.round(width * 1.18), MAX_HEIGHT) };
}

/** La luz de la portada cambia con lo que se entrenó: así dos entrenos seguidos no son iguales. */
export function stageOf(muscle: MuscleGroup | undefined): CoverStage {
  switch (muscle) {
    case 'chest':
    case 'shoulders':
    case 'triceps':
      return 'brick';
    case 'back':
    case 'biceps':
    case 'forearms':
      return 'pine';
    case 'quads':
    case 'hamstrings':
    case 'glutes':
    case 'calves':
      return 'bronze';
    default:
      return 'graphite';
  }
}

// ─── Páginas ────────────────────────────────────────────────────────────────────

/** Una o varias páginas que se deslizan de costado, con sus puntos debajo. */
export function MediaPager({ pages }: { pages: readonly ReactNode[] }) {
  const styles = useStyles();
  const { width, height } = useMediaSize();
  const offset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    offset.value = event.contentOffset.x / width;
  });
  if (pages.length === 1) return <View style={{ width, height }}>{pages[0]}</View>;
  return (
    <View style={styles.pager}>
      <Animated.ScrollView
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        style={{ width, height }}
      >
        {pages.map((page, index) => (
          <View key={index} style={{ width, height }}>
            {page}
          </View>
        ))}
      </Animated.ScrollView>
      <View
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={styles.dots}
      >
        {pages.map((_, index) => (
          <Dot key={index} index={index} offset={offset} />
        ))}
      </View>
    </View>
  );
}

const DOT = 6;

function Dot({ index, offset }: { index: number; offset: SharedValue<number> }) {
  const styles = useStyles();
  const grow = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(offset.value - index));
    return { width: DOT + near * DOT * 2, opacity: interpolate(near, [0, 1], [0.28, 1]) };
  });
  return <Animated.View style={[styles.dot, grow]} />;
}

// ─── Portada ────────────────────────────────────────────────────────────────────

type StudioProps = {
  stage: CoverStage;
  exercise?: Drawn;
  /** Solo la que está a la vista se mueve. */
  moving: boolean;
  width: number;
  height: number;
};

/** El ejercicio en un estudio a oscuras, con una luz detrás. Encima va lo que se hizo. */
export function Studio({ stage, exercise, moving, width, height }: StudioProps) {
  const id = useId();
  const [light, dark] = coverColors.stages[stage];
  const art = Math.min(width * 0.94, height * 0.74);
  const top = height * 0.03;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`${id}l`} cx="50%" cy="38%" rx="78%" ry="62%">
            <Stop offset="0" stopColor={light} />
            <Stop offset="1" stopColor={dark} />
          </RadialGradient>
          <RadialGradient id={`${id}s`} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={coverColors.shade} stopOpacity={0.5} />
            <Stop offset="1" stopColor={coverColors.shade} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill={`url(#${id}l)`} />
        {exercise ? (
          <Ellipse
            cx={width / 2}
            cy={top + art * 0.9}
            rx={art * 0.46}
            ry={art * 0.07}
            fill={`url(#${id}s)`}
          />
        ) : null}
      </Svg>
      {exercise ? (
        <View style={{ position: 'absolute', top, left: (width - art) / 2 }}>
          <ExerciseArt exercise={exercise} size={art} moving={moving} bare />
        </View>
      ) : null}
    </View>
  );
}

type CoverProps = Omit<StudioProps, 'width' | 'height'> & { children?: ReactNode };

/** El estudio al tamaño de una publicación. */
export function Cover({ children, ...studio }: CoverProps) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Studio {...studio} {...useMediaSize()} />
      {children}
    </View>
  );
}

type MediaCaptionProps = {
  /** "3 récords". */
  badge?: string;
  /** Una línea chica encima del título: qué es ese número. */
  kicker?: string;
  title: string;
  /** Una cifra en lugar de un nombre: más grande. */
  figure?: boolean;
  stats?: readonly { value: string; label: string }[];
  /** A la derecha: empezar la rutina. */
  action?: ReactNode;
};

/** Lo que se hizo, escrito abajo sobre la foto o la portada. */
export function MediaCaption({
  badge,
  kicker,
  title,
  figure = false,
  stats = [],
  action,
}: MediaCaptionProps) {
  const styles = useStyles();
  return (
    <View pointerEvents="box-none" style={styles.caption}>
      <LinearGradient
        colors={coverColors.scrim}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.captionRow}>
        <View accessible style={styles.captionText}>
          {badge ? (
            <View style={styles.badge}>
              <Text variant="caption" style={styles.badgeText}>
                {badge}
              </Text>
            </View>
          ) : null}
          {kicker ? (
            <Text variant="label" style={styles.soft}>
              {kicker}
            </Text>
          ) : null}
          <Text
            variant={figure ? 'timer' : 'title'}
            numberOfLines={figure ? 1 : 2}
            adjustsFontSizeToFit={figure}
            minimumFontScale={0.5}
            style={styles.ink}
          >
            {title}
          </Text>
          {stats.length > 0 ? (
            <View style={styles.stats}>
              {stats.map(({ value, label }) => (
                <Text key={value + label} variant="value" style={styles.ink}>
                  {value}
                  {label ? (
                    <Text variant="bodySm" style={styles.soft}>
                      {` ${label}`}
                    </Text>
                  ) : null}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
        {action}
      </View>
    </View>
  );
}

// ─── Ejercicios y músculos ──────────────────────────────────────────────────────

type ExercisePageProps = {
  exercises: readonly (Drawn & { name: string; sets: string; best: string; record: boolean })[];
  more: number;
};

/** Qué hizo, ejercicio por ejercicio, con su mejor serie. */
export function ExercisePage({ exercises, more }: ExercisePageProps) {
  const styles = useStyles();
  return (
    <View style={styles.page}>
      <View style={styles.exercises}>
        {exercises.map((exercise) => (
          <View key={exercise.slug} accessible style={styles.exercise}>
            <ExerciseArt exercise={exercise} size={ROW_ART} />
            <View style={styles.exerciseText}>
              <Text variant="cardTitle" numberOfLines={1}>
                {exercise.name}
              </Text>
              <Text variant="bodySm" tone="secondary">
                {exercise.record ? `${exercise.sets} · récord` : exercise.sets}
              </Text>
            </View>
            <Text variant="value" tone={exercise.record ? 'fire' : 'primary'}>
              {exercise.best}
            </Text>
          </View>
        ))}
      </View>
      {more > 0 ? (
        <Text variant="bodySm" tone="secondary">
          y {more} más
        </Text>
      ) : null}
    </View>
  );
}

type MusclePageProps = { sets: MuscleSets; names: string };

/** Los músculos que encendió. */
export function MusclePage({ sets, names }: MusclePageProps) {
  const styles = useStyles();
  const { gradients } = useTheme();
  const { height } = useMediaSize();
  return (
    <View style={styles.page}>
      <LinearGradient colors={gradients.stage} style={StyleSheet.absoluteFill} />
      <View style={styles.body}>
        <BodyMap sets={sets} height={height * 0.74} />
      </View>
      <Text variant="cardTitle" numberOfLines={2} style={styles.center}>
        {names}
      </Text>
    </View>
  );
}

const ROW_ART = 60;

const useStyles = makeStyles(({ colors }) => ({
  pager: { gap: space.md },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.xs + 2, height: DOT },
  dot: { height: DOT, borderRadius: radius.pill, backgroundColor: colors.text },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 88 },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
  },
  captionText: { flex: 1, gap: space.xs },
  ink: { color: coverColors.ink },
  soft: { color: coverColors.inkSoft },
  badge: {
    alignSelf: 'flex-start',
    marginBottom: space.xs,
    paddingVertical: space.xs,
    paddingHorizontal: space.sm + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
  badgeText: { color: colors.onHeat },
  stats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs },
  page: {
    flex: 1,
    justifyContent: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
    backgroundColor: colors.surface,
  },
  exercises: { gap: space.md },
  exercise: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  exerciseText: { flex: 1 },
  body: { alignItems: 'center' },
  center: { textAlign: 'center' },
}));
