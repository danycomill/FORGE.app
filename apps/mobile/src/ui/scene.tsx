import art_day from '../../assets/forge/day.jpg';
import art_night from '../../assets/forge/night.jpg';
import art_dusk from '../../assets/forge/dusk.jpg';
import art_dawn from '../../assets/forge/dawn.jpg';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Flag } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '@/lib/clock';

import { Brasa, type BrasaHeat, type BrasaMood } from './brasa';
import { timings } from './motion';
import { Sparks } from './sparks';
import { Text } from './text';
import { iconSize, radius, shadow, size, space, type Theme } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** El paisaje se dibuja en 412 × 420 y se ajusta al ancho, apoyado abajo. */
const WIDTH = 412;
const HEIGHT = 420;

const scenery = {
  day: art_day,
  night: art_night,
  dusk: art_dusk,
  dawn: art_dawn,
};
const FLAG = { y: 250 };
/** La brasa nunca tapa la bandera: ahí llega recién con el metal nuevo. */
const LAST = 0.86;
const BRASA = 132;
const EDGE = 10;
/** El cartel de la cima nunca queda detrás de los botones de arriba. */
const UNDER_BUTTONS = size.touch + space.xl;

/** Por dónde va el camino: 0 abajo, 1 en la bandera. */
function trail(t: number): { x: number; y: number } {
  'worklet';
  const u = 1 - t;
  const mix = (a: number, b: number, c: number, d: number) =>
    u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  return { x: mix(66, 150, 210, 320), y: mix(374, 364, 337, 291) };
}

export type Daytime = keyof Theme['worlds'];

/** El cielo sigue la hora del teléfono. */
export function daytimeAt(hour: number): Daytime {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 18) return 'day';
  if (hour >= 18 && hour < 21) return 'dusk';
  return 'night';
}

export function useDaytime(): Daytime {
  return daytimeAt(new Date(useNow(60_000)).getHours());
}

/** Lo que ocupa el paisaje en una pantalla: con el teléfono apaisado o muy ancho no la llena. */
export function useSceneHeight(): number {
  const { width, height } = useWindowDimensions();
  return Math.round(Math.min((width * HEIGHT) / WIDTH, height * 0.58));
}

type SceneProps = {
  height: number;
  /** Sin esto el paisaje va solo: todavía no se sabe cómo está. */
  heat?: BrasaHeat;
  mood?: BrasaMood;
  /** 0 a 1: cuánto subió hacia la bandera. */
  progress?: number;
  /** Qué hay en la cima: "Acero en 8 días". */
  goal?: string;
  cheer?: number;
  /** Cada golpe suelta chispas. */
  strike?: number;
  scrollY?: SharedValue<number>;
  /** Sin sol ni luna: algo se escribe justo ahí. */
  clear?: boolean;
};

/** Un cerro, la hora del día y tu brasa subiendo hacia el próximo metal. */
export function Scene({
  height,
  heat,
  mood,
  progress = 0,
  goal,
  cheer,
  strike = 0,
  scrollY,
  clear = false,
}: SceneProps) {
  const { worlds, colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const now = new Date(useNow(60_000));
  const time = daytimeAt(now.getHours());
  const world = worlds[time];
  // En una tablet el cerro se estira a lo ancho; lo demás conserva su forma.
  const wide = width / WIDTH;
  const scale = Math.min(wide, height / (HEIGHT * 0.75));
  const top = height - HEIGHT * scale;

  const target = Math.min(1, Math.max(0, progress)) * LAST;
  // Llega caminando desde un poco más abajo.
  const [from] = useState(Math.max(0, target - 0.24));
  const at = useSharedValue(from);
  const visible = heat !== undefined;
  useEffect(() => {
    if (visible) at.value = withDelay(260, withTiming(target, WALK));
  }, [at, target, visible]);

  const side = BRASA * scale;
  const place = useAnimatedStyle(() => {
    const { x, y } = trail(at.value);
    const moving = Math.abs(target - at.value) > 0.004;
    const step = moving ? Math.abs(Math.sin(at.value * 60)) * 7 : 0;
    return {
      transform: [
        // Al pie del cerro no se sale por la izquierda.
        { translateX: Math.max(EDGE, x * wide - side / 2) },
        {
          translateY:
            Math.min(0, top) +
            (y + 4 - step) * Math.max(scale, height / HEIGHT) -
            side * (112 / 120),
        },
      ],
    };
  });
  const drift = useAnimatedStyle(() => ({
    transform: [{ translateY: scrollY ? -Math.max(0, scrollY.value) : 0 }],
  }));

  return (
    <Animated.View style={[styles.scene, { height }, drift]}>
      <LinearGradient colors={world.sky} style={StyleSheet.absoluteFill} />
      <Image
        source={scenery[time]}
        style={[
          styles.art,
          {
            width,
            height: Math.max(height, HEIGHT * scale),
            top: Math.min(0, top),
            opacity: clear ? 0.54 : 1,
          },
        ]}
        resizeMode="stretch"
      />
      <LinearGradient
        style={StyleSheet.absoluteFill}
        locations={[0, 0.41, 0.77]}
        colors={
          world.light
            ? ['#090C27BC', '#10152C8C', '#10152C18']
            : ['#FFF5E8ED', '#FFF8F0A6', '#FFF8F000']
        }
      />
      {goal ? (
        <View
          style={[
            styles.goal,
            {
              top: Math.max(
                insets.top + UNDER_BUTTONS,
                Math.min(0, top) + (FLAG.y - 108) * Math.max(scale, height / HEIGHT),
              ),
            },
          ]}
        >
          <Flag color={colors.fire} size={iconSize.pill} />
          <Text variant="label" maxFontSizeMultiplier={1.3}>
            {goal}
          </Text>
        </View>
      ) : null}
      {heat ? (
        <Animated.View style={[styles.brasa, place]}>
          <Brasa pose="run" size={side} heat={heat} mood={mood} cheer={cheer} />
          <Sparks strike={strike} x={side / 2} y={side * 0.4} reach={side * 1.3} />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const WALK = { duration: 1700, easing: timings.heat.easing };

const useStyles = makeStyles(({ colors }) => ({
  scene: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  art: { position: 'absolute', left: 0 },
  bleed: { flexGrow: 1, marginHorizontal: -space.xl },
  over: { paddingTop: space.lg, paddingHorizontal: space.xl },
  sheet: {
    flexGrow: 1,
    gap: space.lg,
    paddingTop: space.xl,
    paddingHorizontal: space.xl,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.bg,
  },
  brasa: { position: 'absolute', left: 0, top: 0 },
  goal: {
    position: 'absolute',
    right: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    paddingVertical: space.sm - 1,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
}));

/** Los íconos del sistema, claros sobre un cielo oscuro. Solo mientras se ve la pantalla. */
export function SceneStatusBar() {
  const { worlds } = useTheme();
  const focused = useIsFocused();
  const time = useDaytime();
  return focused ? <StatusBar style={worlds[time].light ? 'light' : 'dark'} /> : null;
}

/** El color de lo que se escribe sobre el cielo. */
export function useSceneInk(): string {
  const { worlds } = useTheme();
  return worlds[useDaytime()].ink;
}

type SceneSheetProps = {
  children: ReactNode;
  /** Lo que mide el paisaje de atrás. */
  scene: number;
  /** Lo que va escrito sobre el cielo. */
  over?: ReactNode;
  /** Tocar el paisaje. */
  onPoke?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** El contenido de una pantalla con paisaje: una hoja que sube por delante del cerro. */
export function SceneSheet({ children, scene, over, onPoke, style }: SceneSheetProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.bleed}>
      <Pressable
        accessible={false}
        onPress={onPoke}
        style={[styles.over, { height: scene - insets.top - space.xxl }]}
      >
        {over}
      </Pressable>
      <View style={[styles.sheet, style]}>{children}</View>
    </View>
  );
}
