import { ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text, type TextTone } from './text';
import { fonts, radius, size, space, type ThemeColors } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type PillTone = 'neutral' | 'info' | 'muted' | 'hot' | 'level' | 'amber' | 'ice' | 'live' | 'gold';

const toneColors: Record<
  PillTone,
  { bg: keyof ThemeColors; fg: keyof ThemeColors; text: TextTone; border?: keyof ThemeColors }
> = {
  neutral: { bg: 'surface', fg: 'textSecondary', text: 'secondary' },
  /** Un dato importante sobre el fondo de la pantalla: con borde e ícono encendido. */
  info: { bg: 'surface', fg: 'fire', text: 'primary', border: 'border' },
  /** Adentro de una card. */
  muted: { bg: 'cellEmpty', fg: 'textSecondary', text: 'primary' },
  hot: { bg: 'hotSurface', fg: 'fire', text: 'fire' },
  /** Tu nivel de metal ("Acero fundido"). */
  level: { bg: 'hotSurface', fg: 'fire', text: 'primary', border: 'hotBorder' },
  /** Un total sobre ámbar tostado ("Total 420 kg · Top 8 %"). */
  amber: { bg: 'amberSurface', fg: 'onAmber', text: 'onAmber' },
  ice: { bg: 'iceSurface', fg: 'ice', text: 'onIce' },
  live: { bg: 'liveSurface', fg: 'live', text: 'live' },
  gold: { bg: 'hotSurfaceStrong', fg: 'gold', text: 'gold' },
};

type PillProps = {
  label: string;
  icon?: LucideIcon;
  tone?: PillTone;
  /** Más baja, para la cabecera de una card. */
  small?: boolean;
};

/** Pill informativa: ícono + texto ("1.240° · Acero fundido", "×2 escudos", "Top 1 %"). */
export function Pill({ label, icon: Icon, tone = 'neutral', small = false }: PillProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { bg, fg, text, border } = toneColors[tone];

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: colors[bg] },
        border && { borderWidth: 1, borderColor: colors[border] },
        small && styles.small,
      ]}
    >
      {Icon ? <Icon color={colors[fg]} size={size.iconSm} strokeWidth={2} /> : null}
      <Text variant={small ? 'caption' : 'bodySm'} tone={text} style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

/** "En vivo · {gym}" con punto verde y escudo de verificado (pantalla 02). Sin gym: "En vivo". */
export function LivePill({ gym, verified = true }: { gym?: string; verified?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={[styles.pill, { backgroundColor: colors.liveSurface }]}>
      <View style={styles.dot} />
      <Text variant="bodySm" tone="live" style={styles.label}>
        {gym ? `En vivo · ${gym}` : 'En vivo'}
      </Text>
      {verified ? <ShieldCheck color={colors.live} size={size.iconSm} strokeWidth={2} /> : null}
    </View>
  );
}

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

/** Chip seleccionable (filtros, plantillas, deportes). */
export function Chip({ label, selected = false, onPress }: ChipProps) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text variant="bodySm" tone={selected ? 'onChipSelected' : 'primary'} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    paddingVertical: space.xs + 2,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
  },
  small: { paddingVertical: space.xs, paddingHorizontal: space.sm + 2 },
  label: { flexShrink: 1, fontFamily: fonts.textMedium },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.live,
  },
  chip: {
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    borderColor: colors.chipSelected,
    backgroundColor: colors.chipSelected,
  },
}));
