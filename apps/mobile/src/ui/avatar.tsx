import { initials } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, View } from 'react-native';

import { Text } from './text';
import { fonts, radius, size } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Qué fondo le toca a un nombre: siempre el mismo, en todas las pantallas. */
function tintIndex(name: string, count: number): number {
  // FNV-1a: reparte bien aunque los nombres se parezcan.
  let hash = 2_166_136_261;
  for (const letter of name) hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), 16_777_619);
  return (hash >>> 0) % count;
}

type AvatarProps = {
  name: string;
  /** Foto de perfil; sin foto se muestran las iniciales sobre uno de los fondos de `avatars`. */
  uri?: string | null;
  size?: number;
  /** Aro naranja: racha activa. */
  ring?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/** Avatar: foto o iniciales, con aro opcional (docs/16 §6). */
export function Avatar({
  name,
  uri,
  size: diameter = size.avatarHeader,
  ring = false,
  onPress,
  accessibilityLabel,
}: AvatarProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const ringWidth = !ring ? 0 : diameter > size.avatarHeader ? 3 : 2.5;
  const inner = diameter - ringWidth * 2;
  const circle = { width: inner, height: inner, borderRadius: radius.pill };

  const content = uri ? (
    <Image source={{ uri }} style={circle} accessibilityIgnoresInvertColors />
  ) : (
    <LinearGradient
      colors={gradients.avatars[tintIndex(name, gradients.avatars.length)] ?? gradients.primary}
      style={[circle, styles.center]}
    >
      <Text
        style={[styles.initials, { fontSize: inner * 0.38, color: colors.onCream }]}
        allowFontScaling={false}
      >
        {initials(name)}
      </Text>
    </LinearGradient>
  );

  const body = (
    <View
      style={[
        styles.center,
        {
          width: diameter,
          height: diameter,
          borderRadius: radius.pill,
          borderWidth: ringWidth,
          borderColor: colors.fire,
        },
      ]}
    >
      {content}
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? name}
      onPress={onPress}
    >
      {body}
    </Pressable>
  );
}

type AvatarStackProps = {
  people: readonly { name: string; uri?: string | null }[];
  max?: number;
  size?: number;
};

/** Borde que separa un avatar del siguiente. */
const STACK_BORDER = 2;

/** Avatares apilados (amigos entrenando ahora). Muestra "+N" si hay más de `max`. */
export function AvatarStack({ people, max = 4, size: diameter = 32 }: AvatarStackProps) {
  const styles = useStyles();
  const visible = people.slice(0, max);
  const rest = people.length - visible.length;
  // Cada uno tapa un 30 % del anterior, sin contar el borde de los dos.
  const overlap = -(diameter * 0.3 + STACK_BORDER * 2);

  return (
    <View style={styles.stack}>
      {visible.map((person, index) => (
        <View
          key={`${person.name}-${index}`}
          style={[styles.stackItem, { marginLeft: index === 0 ? 0 : overlap }]}
        >
          <Avatar name={person.name} uri={person.uri} size={diameter} />
        </View>
      ))}
      {rest > 0 ? (
        <View
          style={[
            styles.stackItem,
            styles.more,
            { width: diameter, height: diameter, marginLeft: overlap },
          ]}
        >
          <Text variant="bodySm" tone="secondary">
            +{rest}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  center: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: fonts.textSemibold },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackItem: {
    borderRadius: radius.pill,
    borderWidth: STACK_BORDER,
    borderColor: colors.surface,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
}));
