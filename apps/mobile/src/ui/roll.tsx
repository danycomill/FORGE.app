import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { STAGGER } from './motion';
import { Text, type TextTone, type TextVariant } from './text';
import { type } from './theme';

type RollProps = {
  /** Lo que se lee, ya con su formato: "1.240", "82,5 kg", "0:45". */
  value: string;
  variant?: TextVariant;
  tone?: TextTone;
  /** Sobre un cielo, que no tiene un tono del tema. */
  color?: string;
  /** Todas las cifras del mismo ancho: para un reloj, que cambia cada segundo. */
  fixed?: boolean;
  /** Multiplica el tamaño de la variante. */
  scale?: number;
};

/** Ancho de una cifra de Geist respecto de su tamaño. */
const DIGIT = 0.62;
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const roll = { stiffness: 120, damping: 19, mass: 1 } as const;

/**
 * Una cifra que rueda hasta su valor, como el contador de una máquina. Cada dígito gira por su cuenta
 * y los de la derecha llegan después. Un lector de pantalla lee el número entero.
 */
export function Roll({
  value,
  variant = 'stat',
  tone,
  color,
  fixed = false,
  scale = 1,
}: RollProps) {
  const reduced = useReducedMotion();
  const base = type[variant];
  const text = {
    fontSize: base.fontSize * scale,
    lineHeight: base.lineHeight * scale,
    ...(color !== undefined && { color }),
  };
  const chars = [...value];
  return (
    <View
      accessible
      accessibilityLabel={value}
      style={{ flexDirection: 'row', height: text.lineHeight }}
    >
      {chars.map((char, index) => {
        // La clave cuenta desde la derecha: de 99 a 100, las unidades siguen siendo las unidades.
        const place = chars.length - index;
        const digit = DIGITS.indexOf(char as (typeof DIGITS)[number]);
        return digit < 0 || reduced ? (
          <Text key={place} variant={variant} tone={tone} style={text} maxFontSizeMultiplier={1}>
            {char === ' ' ? '\u00a0' : char}
          </Text>
        ) : (
          <Digit
            key={place}
            digit={digit}
            order={index}
            variant={variant}
            tone={tone}
            text={text}
            width={fixed ? text.fontSize * DIGIT : undefined}
          />
        );
      })}
    </View>
  );
}

type DigitProps = {
  digit: number;
  order: number;
  variant: TextVariant;
  tone?: TextTone;
  text: { fontSize: number; lineHeight: number; color?: string };
  width?: number;
};

function Digit({ digit, order, variant, tone, text, width }: DigitProps) {
  // La primera vez cada uno espera al de su izquierda; después cambian todos juntos.
  const [delay] = useState(order * STAGGER);
  const position = useSharedValue(0);
  const started = useSharedValue(false);

  useEffect(() => {
    position.value = started.value
      ? withSpring(digit, roll)
      : withDelay(delay, withSpring(digit, roll));
    started.value = true;
  }, [digit, delay, position, started]);

  const strip = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.value * text.lineHeight }],
  }));
  const face = { ...text, textAlign: 'center' as const };

  return (
    <View style={{ width, height: text.lineHeight, overflow: 'hidden' }}>
      {/* Invisible: le da al lugar el ancho de su cifra. */}
      <Text variant={variant} style={[face, { opacity: 0 }]} maxFontSizeMultiplier={1}>
        {digit}
      </Text>
      <Animated.View style={[{ position: 'absolute', top: 0, left: -20, right: -20 }, strip]}>
        {DIGITS.map((each) => (
          <Text key={each} variant={variant} tone={tone} style={face} maxFontSizeMultiplier={1}>
            {each}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}
