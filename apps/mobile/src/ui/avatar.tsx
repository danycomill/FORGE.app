import { initials } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, View } from 'react-native';

import { Text } from './text';
import { fonts, radius, size } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Qué fondo le toca a un nombre: siempre el mismo, en todas las pantallas. */
function tintIndex(name: string, count: number): number {
  // FNV-1a: reparte bien aunque los nombres se parezcan.
  let hash = 2_166_136_261;
  for (const letter of name) hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), 16_777_619);
  return (hash >>> 0) % count;
}

/** Desde este diámetro el aro es de 3 pt. */
const LARGE = 60;

type AvatarProps = {
  name: string;
  /** Foto de perfil; sin foto se muestran las iniciales sobre uno de los fondos de `avatars`. */
  uri?: string | null;
  size?: number;
  /** Aro encendido: entrena ahora o su racha está viva. */
  ring?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/** Avatar: foto o iniciales, con aro opcional (docs/16 §6). */
export function Avatar({
  name,
  uri,
  size: diameter = size.avatar,
  ring = false,
  onPress,
  accessibilityLabel,
}: AvatarProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  // Más finos en los chicos (pantallas 03 y 04) que en el perfil.
  const ringWidth = !ring ? 0 : diameter < LARGE ? 2 : 3;
  const inner = diameter - ringWidth * 2;
  const circle = { width: inner, height: inner, borderRadius: radius.pill };

  // La foto que no se pudo cargar: van las iniciales, no un círculo vacío.
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const content =
    uri && uri !== failedUri ? (
      <Image
        source={{ uri }}
        style={circle}
        accessibilityIgnoresInvertColors
        onError={() => setFailedUri(uri)}
      />
    ) : (
      <LinearGradient
        colors={gradients.avatars[tintIndex(name, gradients.avatars.length)] ?? gradients.fade}
        style={[circle, styles.center]}
      >
        <Text style={[styles.initials, { fontSize: diameter * 0.36 }]} allowFontScaling={false}>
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
          borderColor: colors.heat,
        },
      ]}
    >
      {content}
    </View>
  );

  if (!onPress) return body;
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? name}
      onPress={onPress}
    >
      {body}
    </Touch>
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
  // Sobre los fondos claros de `avatars`, que son los mismos en los dos temas.
  initials: { fontFamily: fonts.textSemibold, color: colors.onAvatar },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackItem: {
    borderRadius: radius.pill,
    borderWidth: STACK_BORDER,
    borderColor: colors.bg,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.control,
  },
}));
