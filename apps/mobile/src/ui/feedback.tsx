import { CircleAlert, CircleCheck, type LucideIcon } from 'lucide-react-native';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type DimensionValue,
} from 'react-native';
import Animated, {
  FadeInUp,
  FadeOutUp,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LightButton, TextLink } from './buttons';
import { Brasa } from './brasa';
import { springs, timings } from './motion';
import { Text } from './text';
import { iconSize, radius, shadow, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  children: ReactNode;
};

/** Cuánto hay que bajarla, o con qué velocidad soltarla, para que se cierre. */
const DISMISS_DISTANCE = 90;
const DISMISS_SPEED = 0.6;

/** Hoja desde abajo. Se cierra tocando afuera, con Atrás o bajándola con el dedo. */
export function BottomSheet({ visible, onClose, title, message, children }: BottomSheetProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const [sheetHeight, setSheetHeight] = useState(0);
  /** 0 cerrada, 1 abierta. */
  const open = useSharedValue(0);
  const drag = useSharedValue(0);

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      drag.value = 0;
      // Recién cuando se sabe cuánto mide: si no, arrancaría desde cualquier lado.
      if (sheetHeight > 0) open.value = withSpring(1, springs.move);
      return;
    }
    open.value = withTiming(0, timings.exit, (finished) => {
      if (finished) runOnJS(setMounted)(false);
    });
  }, [visible, sheetHeight, open, drag]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, { dy, dx }) => dy > 4 && dy > Math.abs(dx),
        onPanResponderMove: (_, { dy }) => {
          // Hacia arriba no hay a dónde ir: acompaña apenas.
          drag.set(dy > 0 ? dy : dy / 8);
        },
        onPanResponderRelease: (_, { dy, vy }) => {
          if (dy > DISMISS_DISTANCE || vy > DISMISS_SPEED) onClose();
          else drag.set(withSpring(0, springs.move));
        },
        onPanResponderTerminate: () => {
          drag.set(withSpring(0, springs.move));
        },
      }),
    [drag, onClose],
  );

  const distance = sheetHeight || height;
  const backdrop = useAnimatedStyle(() => ({ opacity: open.value }));
  const position = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - open.value) * distance + drag.value }],
  }));

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, backdrop]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
      </Animated.View>
      <Animated.View
        onLayout={({ nativeEvent }) => setSheetHeight(nativeEvent.layout.height)}
        style={[styles.sheet, { paddingBottom: insets.bottom + space.xl }, position]}
      >
        <View {...pan.panHandlers} style={styles.handle}>
          <View style={styles.grabber} />
          {title ? (
            <Text variant="name" accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {message ? <Text tone="secondary">{message}</Text> : null}
        </View>
        {children}
        {/* Si el resorte pasa de largo o se la empuja hacia arriba, abajo no se ve un hueco. */}
        <View style={styles.underside} />
      </Animated.View>
    </Modal>
  );
}

type ToastProps = {
  message: string;
  tone?: 'success' | 'error';
  visible: boolean;
  onHide: () => void;
  /** Milisegundos hasta que se oculta solo. */
  duration?: number;
};

const toastIcons: Record<'success' | 'error', LucideIcon> = {
  success: CircleCheck,
  error: CircleAlert,
};

/** Aviso breve arriba de la pantalla ("Récord nuevo", errores). Se oculta solo. */
export function Toast({ message, tone = 'success', visible, onHide, duration = 2500 }: ToastProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const Icon = toastIcons[tone];

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(onHide, duration);
    return () => clearTimeout(timer);
  }, [visible, duration, onHide]);

  if (!visible) return null;
  return (
    <Animated.View
      entering={FadeInUp.duration(timings.enter.duration)}
      exiting={FadeOutUp.duration(timings.exit.duration)}
      accessibilityLiveRegion="polite"
      style={[styles.toast, { top: insets.top + space.sm }]}
    >
      <Icon color={tone === 'success' ? colors.live : colors.danger} size={iconSize.button} />
      <Text variant="label" style={styles.flex}>
        {message}
      </Text>
    </Animated.View>
  );
}

const EMPTY_BRASA = 128;

type EmptyStateProps = {
  /** Falló algo: la brasa se preocupa. */
  broken?: boolean;
  /** Sin la brasa: ya está en otra parte de la pantalla. */
  plain?: boolean;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
};

/** No hay nada para mostrar, o no se pudo traer: qué pasa y qué se puede hacer. */
export function EmptyState({
  broken = false,
  plain = false,
  title,
  message,
  action,
}: EmptyStateProps) {
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      {plain ? null : (
        <Brasa
          playful
          size={EMPTY_BRASA}
          heat={broken ? 'cold' : 'hot'}
          mood={broken ? 'worried' : 'calm'}
        />
      )}
      <View style={styles.emptyText}>
        <Text variant="name">{title}</Text>
        {message ? <Text tone="secondary">{message}</Text> : null}
      </View>
      {action ? <LightButton label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

type RetryProps = {
  message: string;
  loading: boolean;
  onPress: () => void;
};

/** Falló una parte de la pantalla: el resto sigue a la vista. */
export function Retry({ message, loading, onPress }: RetryProps) {
  const styles = useStyles();
  return (
    <View style={styles.retry}>
      <Text variant="bodySm" tone="secondary" style={styles.flex}>
        {message}
      </Text>
      <TextLink label={loading ? 'Cargando…' : 'Reintentar'} onPress={onPress} />
    </View>
  );
}

type SkeletonProps = {
  width?: DimensionValue;
  height?: number;
  round?: boolean;
  /** De borde a borde: sin esquinas. */
  square?: boolean;
};

/** Bloque gris que late mientras carga. */
export function Skeleton({
  width = '100%',
  height = 16,
  round = false,
  square = false,
}: SkeletonProps) {
  const styles = useStyles();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
  }, [opacity]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width, height, borderRadius: square ? 0 : round ? radius.pill : radius.small },
        pulse,
      ]}
    />
  );
}

/** Filas de una lista mientras carga: el círculo, el nombre y su detalle. */
export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  const styles = useStyles();
  return (
    <View style={styles.rows}>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={styles.row}>
          <Skeleton width={44} height={44} round />
          <View style={styles.rowText}>
            <Skeleton width="52%" height={15} />
            <Skeleton width="34%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Más ancha que un teléfono, una hoja deja de ser una hoja. */
const SHEET_MAX_WIDTH = 520;

const useStyles = makeStyles(({ colors }) => ({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  sheet: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    maxWidth: SHEET_MAX_WIDTH,
    alignSelf: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.surface,
  },
  handle: { gap: space.sm, paddingTop: space.sm + 2 },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    marginBottom: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
  underside: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    height: 200,
    backgroundColor: colors.surface,
  },
  toast: {
    position: 'absolute',
    zIndex: 10,
    left: space.lg,
    right: space.lg,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.surface,
    backgroundColor: colors.surface,
    boxShadow: shadow.float,
  },
  retry: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  empty: { gap: space.xl, paddingVertical: space.xxl },
  emptyText: { gap: space.sm },
  skeleton: { backgroundColor: colors.control },
  rows: { gap: space.lg, paddingVertical: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowText: { flex: 1, gap: space.sm },
}));
