import { ChevronRight } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';

import { Avatar, AvatarStack } from './avatar';
import { Text } from './text';
import { fonts, iconSize, radius, space } from './theme';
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
      <View style={styles.stack}>
        <AvatarStack people={people} size={34} />
      </View>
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
        <Text variant="caption" tone="secondary" numberOfLines={1} style={styles.regular}>
          {detail}
        </Text>
      </View>
      <View style={styles.chevron}>
        <ChevronRight color={colors.textSecondary} size={iconSize.row} />
      </View>
    </Pressable>
  );
}

type LiveAvatarsProps = {
  people: readonly (Person & { id: string })[];
  onPress: (id: string) => void;
};

/** Quiénes entrenan ahora, en una fila que se desliza: avatar con aro y punto en vivo (Social). */
export function LiveAvatars({ people, onPress }: LiveAvatarsProps) {
  const styles = useStyles();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.live}
      contentContainerStyle={styles.liveContent}
    >
      {people.map(({ id, name, uri }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={`${name} está entrenando`}
          accessibilityHint="Abre su perfil"
          onPress={() => onPress(id)}
          style={({ pressed }) => [styles.livePerson, pressed && styles.pressed]}
        >
          <View>
            <Avatar name={name} uri={uri} size={LIVE_AVATAR} ring />
            <View style={styles.liveDot} />
          </View>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {name.split(' ')[0]}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const LIVE_AVATAR = 60;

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
    paddingVertical: space.md,
    paddingLeft: space.lg,
    paddingRight: space.md,
    borderRadius: radius.item,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  text: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.live },
  shrink: { flexShrink: 1 },
  // Llega hasta los bordes de la pantalla: el margen va por dentro.
  live: { flexGrow: 0, marginHorizontal: -space.xl },
  liveContent: { gap: space.md + 2, paddingHorizontal: space.xl },
  livePerson: { width: LIVE_AVATAR, alignItems: 'center', gap: space.xs },
  liveDot: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 16,
    height: 16,
    borderRadius: radius.pill,
    borderWidth: 3,
    borderColor: colors.bg,
    backgroundColor: colors.live,
  },
  // El borde del primer avatar y la flecha traen su propio aire: así el título entra en una línea
  // en un iPhone de 393.
  stack: { marginLeft: -2 },
  chevron: { marginLeft: -space.md, marginRight: -space.sm - 2 },
  regular: { fontFamily: fonts.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
}));
