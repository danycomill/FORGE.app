import { CircleAlert, CircleCheck, type LucideIcon } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { Modal, Pressable, View, type DimensionValue } from 'react-native';
import Animated, {
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TextLink } from './buttons';
import { PrimaryButton } from './primary-button';
import { Text } from './text';
import { radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
};

/** Hoja inferior con fondo `surface`, radio 28 y agarradera. Toca afuera para cerrar. */
export function BottomSheet({ visible, onClose, title, children }: BottomSheetProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Cerrar" style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space.xxl }]}>
        <View style={styles.grabber} />
        {title ? <Text variant="name">{title}</Text> : null}
        {children}
      </View>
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
      entering={FadeInUp}
      exiting={FadeOutUp}
      accessibilityLiveRegion="polite"
      style={[styles.toast, { top: insets.top + space.sm }]}
    >
      <Icon
        color={tone === 'success' ? colors.live : colors.danger}
        size={size.icon - 4}
        strokeWidth={2}
      />
      <Text variant="body" style={styles.toastText}>
        {message}
      </Text>
    </Animated.View>
  );
}

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
};

/** Estado vacío: ícono en círculo caliente, título, texto y acción opcional. */
export function EmptyState({ icon: Icon, title, message, action }: EmptyStateProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon color={colors.fire} size={size.icon + 4} strokeWidth={size.iconStroke} />
      </View>
      <Text variant="cardTitle" style={styles.centered}>
        {title}
      </Text>
      {message ? (
        <Text tone="secondary" style={styles.centered}>
          {message}
        </Text>
      ) : null}
      {action ? <PrimaryButton label={action.label} onPress={action.onPress} /> : null}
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
};

/** Bloque gris que late mientras carga. */
export function Skeleton({ width = '100%', height = 16, round = false }: SkeletonProps) {
  const styles = useStyles();
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [opacity]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        styles.skeleton,
        { width, height, borderRadius: round ? radius.pill : radius.cell },
        pulse,
      ]}
    />
  );
}

const useStyles = makeStyles(({ colors }) => ({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    gap: space.md,
    paddingTop: space.md,
    paddingHorizontal: space.xl,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.surface,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    marginBottom: space.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
  toast: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  toastText: { flex: 1 },
  retry: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  empty: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl },
  emptyIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.hotSurface,
  },
  centered: { textAlign: 'center' },
  skeleton: { backgroundColor: colors.track },
}));
