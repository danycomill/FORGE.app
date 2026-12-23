import {
  Text as NativeText,
  useWindowDimensions,
  type TextProps as NativeTextProps,
} from 'react-native';

import { type, type ThemeColors } from './theme';
import { useTheme } from './theme-provider';

const tones = {
  primary: 'text',
  secondary: 'textSecondary',
  tertiary: 'textTertiary',
  fire: 'fire',
  amber: 'amberText',
  onAmber: 'onAmber',
  ghost: 'ghostText',
  onHot: 'onHot',
  live: 'liveText',
  onLive: 'onLive',
  ice: 'ice',
  onIce: 'onIce',
  danger: 'danger',
  onGold: 'onGold',
  onCream: 'onCream',
  onChip: 'onChip',
  onChipSelected: 'onChipSelected',
  onAccent: 'onAccent',
  duelMine: 'duelMine',
  duelRival: 'duelRival',
} as const satisfies Record<string, keyof ThemeColors>;

export type TextVariant = keyof typeof type;
export type TextTone = keyof typeof tones;

export type TextProps = NativeTextProps & {
  variant?: TextVariant;
  tone?: TextTone;
};

/** Texto con las variantes tipográficas del design system (docs/16 §3) y el color del tema. */
export function Text({ variant = 'body', tone = 'primary', style, ...props }: TextProps) {
  const { colors } = useTheme();
  return <NativeText style={[type[variant], { color: colors[tones[tone]] }, style]} {...props} />;
}

/** Por debajo de este ancho, con la letra del sistema descontada, hay etiquetas que no entran. */
const TIGHT_WIDTH = 390;

/**
 * Para una etiqueta de una línea: si no entra, se achica antes que cortarse con "…". Solo en
 * teléfonos angostos o con letra grande: Android redondea para abajo en cada intento y la deja un
 * 4 a 8 % más chica aunque entre.
 */
export function useFitLabel() {
  const { width, fontScale } = useWindowDimensions();
  return {
    numberOfLines: 1,
    adjustsFontSizeToFit: width / fontScale < TIGHT_WIDTH,
    minimumFontScale: 0.7,
  } as const;
}
