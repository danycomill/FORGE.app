import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import * as theme from './theme';

const tones = {
  primary: theme.colors.text,
  secondary: theme.colors.textSecondary,
  tertiary: theme.colors.textTertiary,
  fire: theme.colors.fire,
  amber: theme.colors.amber,
  onCream: theme.colors.onCream,
} as const;

export type TextVariant = keyof typeof theme.type;
export type TextTone = keyof typeof tones;

export type TextProps = NativeTextProps & {
  variant?: TextVariant;
  tone?: TextTone;
};

/** Texto con las variantes tipográficas del design system. Versión inicial: T-04 la completa. */
export function Text({ variant = 'body', tone = 'primary', style, ...props }: TextProps) {
  return <NativeText style={[theme.type[variant], { color: tones[tone] }, style]} {...props} />;
}
