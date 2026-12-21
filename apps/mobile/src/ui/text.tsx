import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { type, type ThemeColors } from './theme';
import { useTheme } from './theme-provider';

const tones = {
  primary: 'text',
  secondary: 'textSecondary',
  tertiary: 'textTertiary',
  fire: 'fire',
  amber: 'amber',
  live: 'live',
  ice: 'ice',
  onIce: 'onIce',
  danger: 'danger',
  gold: 'gold',
  onCream: 'onCream',
  onAccent: 'onAccent',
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
