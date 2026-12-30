import { router } from 'expo-router';
import {
  Apple,
  Dumbbell,
  Footprints,
  ListChecks,
  Plus,
  Swords,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useEffect } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRun } from '@/lib/run';
import { startWorkout } from '@/lib/start-workout';
import { useWorkout } from '@/lib/workout';
import { goBack } from '@/ui/back-link';
import { springs, timings } from '@/ui/motion';
import { Text } from '@/ui/text';
import { iconSize, iconStroke, radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

type Action = {
  icon: LucideIcon;
  title: string;
  /** Texto de abajo: qué hace, o que todavía no está. */
  detail: string;
  onPress?: () => void;
};

/** Lo que abre el "+": un menú que crece desde el botón y vuelve a él. */
export default function NuevoScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const hasActive = useWorkout((s) => s.active !== null && !s.outbox.finish && !s.outbox.discard);
  const isRunning = useRun((s) => s.active !== null);
  const open = useSharedValue(0);

  useEffect(() => {
    open.value = withSpring(1, springs.move);
  }, [open]);

  const close = useCallback(() => {
    open.set(
      withTiming(0, timings.exit, (finished) => {
        if (finished) runOnJS(goBack)();
      }),
    );
  }, [open]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => back.remove();
  }, [close]);

  const backdrop = useAnimatedStyle(() => ({ opacity: open.value }));
  const menu = useAnimatedStyle(() => ({
    opacity: Math.min(1, open.value * 1.6),
    transform: [{ translateY: (1 - open.value) * 24 }, { scale: 0.86 + open.value * 0.14 }],
  }));
  const cross = useAnimatedStyle(() => ({ transform: [{ rotate: `${open.value * 45}deg` }] }));

  const actions: Action[] = [
    {
      icon: Dumbbell,
      title: hasActive ? 'Volver al entreno' : 'Empezar entreno',
      detail: hasActive ? 'Tienes uno en curso' : 'Vacío, agregas los ejercicios sobre la marcha',
      onPress: () => startWorkout(undefined, { replace: true }),
    },
    {
      icon: ListChecks,
      title: 'Empezar rutina',
      detail: 'Elige una de las tuyas o crea una nueva',
      onPress: () => router.replace('/rutinas'),
    },
    {
      icon: Footprints,
      title: isRunning ? 'Volver a la carrera' : 'Salir a correr',
      detail: isRunning ? 'Tienes una en curso' : 'Cierra una vuelta y gana lo de adentro',
      onPress: () => router.replace('/correr'),
    },
    {
      icon: Apple,
      title: 'Anotar comida',
      detail: 'Calorías, macros y agua',
      onPress: () => router.replace('/comida/agregar'),
    },
    // Llega en T-22.
    { icon: Swords, title: 'Retar a alguien', detail: 'Muy pronto' },
  ];

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.backdrop, backdrop]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          style={StyleSheet.absoluteFill}
          onPress={close}
        />
      </Animated.View>
      <Animated.View style={[styles.menu, menu]}>
        {actions.map(({ icon: Icon, title, detail, onPress }) => (
          <Touch
            key={title}
            sink="row"
            accessibilityRole="button"
            accessibilityState={{ disabled: !onPress }}
            disabled={!onPress}
            onPress={onPress}
            style={styles.row}
          >
            <View style={[styles.icon, !!onPress && styles.ready]}>
              <Icon color={onPress ? colors.fire : colors.textTertiary} size={iconSize.button} />
            </View>
            <View style={styles.rowText}>
              <Text variant="cardTitle">{title}</Text>
              <Text variant="bodySm" tone="secondary">
                {detail}
              </Text>
            </View>
          </Touch>
        ))}
      </Animated.View>
      {/* El mismo lugar y tamaño que el "+" de la barra, que queda justo debajo. */}
      <View
        style={[styles.dock, { height: size.tabBar, marginBottom: insets.bottom + size.tabBarGap }]}
      >
        <Touch
          accessibilityRole="button"
          accessibilityLabel="Cerrar el menú"
          hitSlop={8}
          onPress={close}
          style={styles.plus}
        >
          <Animated.View style={cross}>
            <Plus color={colors.onInk} size={iconSize.tab} strokeWidth={iconStroke.bold} />
          </Animated.View>
        </Touch>
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  menu: {
    marginHorizontal: space.lg,
    marginBottom: space.sm,
    paddingVertical: space.sm,
    borderRadius: radius.sheet,
    backgroundColor: colors.surface,
    transformOrigin: 'bottom center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    minHeight: 72,
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
  },
  icon: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  ready: { backgroundColor: colors.hotSurface },
  rowText: { flex: 1 },
  dock: { alignItems: 'center', justifyContent: 'center' },
  plus: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
}));
