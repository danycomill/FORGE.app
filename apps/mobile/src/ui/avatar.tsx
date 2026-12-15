import { initials } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, View } from 'react-native';

import { Text } from './text';
import { fonts, radius, size } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type AvatarProps = {
  name: string;
  /** Foto de perfil; sin foto se muestran las iniciales sobre el degradé durazno. */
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
  const ringWidth = ring ? 2 : 0;
  const gap = ring ? 2 : 0;
  const inner = diameter - (ringWidth + gap) * 2;
  const circle = { width: inner, height: inner, borderRadius: radius.pill };

  const content = uri ? (
    <Image source={{ uri }} style={circle} accessibilityIgnoresInvertColors />
  ) : (
    <LinearGradient colors={gradients.avatar} style={[circle, styles.center]}>
      <Text
        style={[styles.initials, { fontSize: inner * 0.36, color: colors.onAccent }]}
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

/** Avatares apilados (amigos entrenando ahora). Muestra "+N" si hay más de `max`. */
export function AvatarStack({ people, max = 4, size: diameter = 32 }: AvatarStackProps) {
  const styles = useStyles();
  const visible = people.slice(0, max);
  const rest = people.length - visible.length;

  return (
    <View style={styles.stack}>
      {visible.map((person, index) => (
        <View
          key={`${person.name}-${index}`}
          style={[styles.stackItem, { marginLeft: index === 0 ? 0 : -diameter / 3 }]}
        >
          <Avatar name={person.name} uri={person.uri} size={diameter} />
        </View>
      ))}
      {rest > 0 ? (
        <View
          style={[
            styles.stackItem,
            styles.more,
            { width: diameter, height: diameter, marginLeft: -diameter / 3 },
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
  initials: { fontFamily: fonts.displayBold },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackItem: {
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
}));
