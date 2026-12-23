import { ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text, type TextTone } from './text';
import { fonts, iconSize, radius, space, type ThemeColors } from './theme';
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
  /** Lo mejor de un lugar, lleno ("Top 1 % en Palermo"). */
  gold: { bg: 'gold', fg: 'onGold', text: 'onGold' },
};

type PillProps = {
  label: string;
  icon?: LucideIcon;
  tone?: PillTone;
  /** Más baja y con la letra más firme, para la cabecera de una card. */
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
      {Icon ? <Icon color={colors[fg]} size={iconSize.pill} /> : null}
      <Text
        variant={small ? 'caption' : 'bodySm'}
        tone={text}
        style={[styles.label, small && styles.strong]}
      >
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
    <View style={[styles.pill, styles.live]}>
      <View style={styles.dot} />
      <Text variant="bodySm" tone="onLive" numberOfLines={1} style={[styles.label, styles.strong]}>
        {gym ? `En vivo · ${gym}` : 'En vivo'}
      </Text>
      {verified ? <ShieldCheck color={colors.live} size={iconSize.pill} /> : null}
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
      hitSlop={{ top: 5, bottom: 5 }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text variant="bodySm" tone={selected ? 'onChipSelected' : 'onChip'} style={styles.strong}>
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
  live: {
    // Un gym de nombre largo se corta: no empuja a los botones de los costados.
    flexShrink: 1,
    alignSelf: 'center',
    gap: space.sm,
    paddingVertical: 7,
    paddingHorizontal: space.md + 2,
    backgroundColor: colors.liveSurface,
  },
  label: { flexShrink: 1, fontFamily: fonts.textMedium },
  strong: { fontFamily: fonts.textSemibold },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.live,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: space.md + 1,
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
