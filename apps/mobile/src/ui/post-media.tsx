import { LinearGradient } from 'expo-linear-gradient';
import { Trophy } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { Text } from './text';
import { coverColors, iconSize, posterColors, radius, space, type PosterTone } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/**
 * Lo que lleva una publicación (docs/16 §6). Con foto, la foto manda: va de borde a borde con lo que
 * se hizo escrito encima. Sin foto no se inventa una imagen: se leen los números y los ejercicios.
 */

const MAX_HEIGHT = 680;

/** 4:5, como se saca una foto parado frente al espejo. */
export function useMediaSize(): { width: number; height: number } {
  const { width } = useWindowDimensions();
  return { width, height: Math.min(Math.round(width * 1.25), MAX_HEIGHT) };
}

// ─── Con foto ───────────────────────────────────────────────────────────────────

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

type Stat = { value: string; label: string };

/** Lo que se hizo, escrito abajo sobre la foto. */
export function MediaCaption({ title, stats }: { title: string; stats: readonly Stat[] }) {
  const styles = useStyles();
  return (
    <View pointerEvents="none" style={styles.caption}>
      <LinearGradient colors={coverColors.scrim} style={StyleSheet.absoluteFill} />
      <Text variant="name" numberOfLines={2} style={styles.ink}>
        {title}
      </Text>
      <View style={styles.captionStats}>
        {stats.map(({ value, label }) => (
          <View key={label} accessible>
            <Text variant="stat" style={styles.ink}>
              {value}
            </Text>
            <Text variant="caption" style={styles.soft}>
              {label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Los ejercicios ─────────────────────────────────────────────────────────────

type ExerciseLinesProps = {
  exercises: readonly { name: string; best: string; record: boolean }[];
  /** Los que no entraron. */
  more: number;
  /** Sobre un cartel: todo con su tinta. */
  ink?: string;
};

/** Qué hizo, ejercicio por ejercicio, con su mejor serie. El récord se reconoce por la copa. */
export function ExerciseLines({ exercises, more, ink }: ExerciseLinesProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const paint = ink ? { color: ink } : null;
  return (
    <View style={styles.lines}>
      {exercises.map(({ name, best, record }) => (
        <View
          key={name}
          accessible
          accessibilityLabel={[name, best, record ? 'récord' : null].filter(Boolean).join(', ')}
          style={styles.line}
        >
          <Text variant="cardTitle" numberOfLines={1} style={[styles.lineName, paint]}>
            {name}
          </Text>
          {record ? <Trophy color={ink ?? colors.fire} size={iconSize.inline} /> : null}
          <Text variant="value" tone={record ? 'fire' : 'primary'} style={paint}>
            {best}
          </Text>
        </View>
      ))}
      {more > 0 ? (
        <Text variant="bodySm" tone="secondary" style={paint}>
          y {more} más
        </Text>
      ) : null}
    </View>
  );
}

type ExercisePageProps = Omit<ExerciseLinesProps, 'ink'> & {
  title: string;
  /** El color del cartel que tiene al lado. */
  tone?: PosterTone;
};

/** Los mismos ejercicios al deslizar la foto o el cartel. */
export function ExercisePage({ title, tone, ...lines }: ExercisePageProps) {
  const styles = useStyles();
  const look = tone && posterColors[tone];
  return (
    <View style={[styles.page, look && { backgroundColor: look.bg }]}>
      <Text variant="title" numberOfLines={2} style={look && { color: look.ink }}>
        {title}
      </Text>
      <ExerciseLines {...lines} ink={look?.ink} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  pager: { gap: space.md },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.xs + 2, height: DOT },
  dot: { height: DOT, borderRadius: radius.pill, backgroundColor: colors.heat },
  caption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: space.sm,
    paddingTop: 96,
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
  },
  captionStats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xxl, rowGap: space.xs },
  ink: { color: coverColors.ink },
  soft: { color: coverColors.inkSoft },
  lines: { gap: space.lg },
  line: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  lineName: { flex: 1 },
  page: {
    flex: 1,
    justifyContent: 'center',
    gap: space.xl,
    paddingHorizontal: space.xl,
    backgroundColor: colors.surface,
  },
}));
