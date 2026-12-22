import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Avatar, AvatarStack } from './avatar';
import { Text } from './text';
import { radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type Person = { name: string; uri?: string | null };

type FriendsCardProps = {
  people: readonly Person[];
  /** "4 amigos entrenando ahora". */
  title: string;
  /** Qué está haciendo uno de ellos. */
  detail: string;
  onPress: () => void;
};

/** Card "N amigos entrenando ahora" de Forja: avatares apilados, punto en vivo y flecha. */
export function FriendsCard({ people, title, detail, onPress }: FriendsCardProps) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <AvatarStack people={people} />
      <View style={styles.text}>
        <View style={styles.titleRow}>
          <View style={styles.dot} />
          <Text
            variant="rowTitle"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={styles.shrink}
          >
            {title}
          </Text>
        </View>
        <Text variant="bodySm" tone="secondary" numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <View style={styles.chevron}>
        <ChevronRight color={colors.textSecondary} size={size.icon - 4} strokeWidth={2.25} />
      </View>
    </Pressable>
  );
}

type FriendRowProps = Person & {
  /** Gym y hace cuánto empezó. */
  detail: string;
  /** Su última serie. */
  lastSet: string | null;
  /** Abre su perfil. */
  onPress: () => void;
};

/** Un amigo en la lista de los que entrenan ahora. */
export function FriendRow({ name, uri, detail, lastSet, onPress }: FriendRowProps) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, detail, lastSet].filter(Boolean).join('. ')}
      accessibilityHint="Abre su perfil"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={name} uri={uri} />
      <View style={styles.text}>
        <Text variant="cardTitle" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="bodySm" tone="secondary">
          {detail}
        </Text>
        {lastSet ? <Text variant="bodySm">{lastSet}</Text> : null}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.lg,
    paddingLeft: space.lg,
    paddingRight: space.md,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  text: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.live },
  shrink: { flexShrink: 1 },
  // El ícono trae su propio aire: así el título entra en una línea en un iPhone de 393.
  chevron: { marginHorizontal: -space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
}));
