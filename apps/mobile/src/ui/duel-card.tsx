import { formatNumber } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { Crown, Swords } from 'lucide-react-native';
import { View } from 'react-native';

import { Avatar } from './avatar';
import { Text } from './text';
import { fonts, iconSize, radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type Duelist = {
  name: string;
  uri?: string | null;
  score: number;
  /** Ganó el duelo: lleva la corona. */
  winner?: boolean;
};

type DuelCardProps = {
  title: string;
  timeLeft?: string;
  me: Duelist;
  rival: Duelist;
  bet?: string;
};

/** Duelo: eyebrow + tiempo, dos avatares, puntajes, barra dividida y apuesta (pantalla 04). */
export function DuelCard({ title, timeLeft, me, rival, bet }: DuelCardProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const total = me.score + rival.score;
  const share = total > 0 ? me.score / total : 0.5;

  return (
    <LinearGradient colors={gradients.duel} style={styles.card}>
      <View style={styles.header}>
        <View style={styles.eyebrow}>
          <Swords color={colors.amberText} size={iconSize.pill} />
          <Text variant="label" tone="amber" style={styles.shrink}>
            Duelo · {title}
          </Text>
        </View>
        {timeLeft ? (
          <Text variant="caption" tone="secondary" style={styles.regular}>
            {timeLeft}
          </Text>
        ) : null}
      </View>

      <View style={styles.sides}>
        <Side person={me} mine />
        <Text variant="number" tone="tertiary">
          VS
        </Text>
        <Side person={rival} />
      </View>

      <View style={styles.bar}>
        <LinearGradient
          colors={gradients.primary}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[styles.mine, { flex: share }]}
        />
        <View style={styles.marker} />
        <View style={[styles.theirs, { flex: 1 - share }]} />
      </View>

      {bet ? (
        <View style={styles.bet}>
          <Text variant="bodySm">
            <Text variant="bodySm" tone="amber" style={styles.betLabel}>
              Apuesta:{' '}
            </Text>
            {bet}
          </Text>
        </View>
      ) : null}
    </LinearGradient>
  );
}

function Side({ person, mine = false }: { person: Duelist; mine?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.side, !mine && styles.right]}>
      <View>
        <Avatar name={person.name} uri={person.uri} size={48} ring={mine} />
        {person.winner ? (
          <View accessible accessibilityLabel="Ganó el duelo" style={styles.crown}>
            <Crown color={colors.gold} fill={colors.gold} size={iconSize.pill} />
          </View>
        ) : null}
      </View>
      <Text variant="rowTitle" numberOfLines={1}>
        {person.name}
      </Text>
      <Text
        variant="score"
        tone={mine ? 'duelMine' : 'duelRival'}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
      >
        {formatNumber(person.score)}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    gap: space.md + 2,
    padding: space.lg + 2,
    borderRadius: radius.sheet,
    borderWidth: 1,
    borderColor: colors.hotBorder,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  eyebrow: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  shrink: { flexShrink: 1 },
  regular: { fontFamily: fonts.text },
  sides: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  side: { flex: 1, alignItems: 'flex-start', gap: space.sm },
  right: { alignItems: 'flex-end' },
  crown: {
    position: 'absolute',
    top: -6,
    right: -8,
    padding: space.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.hotSurfaceStrong,
  },
  bar: { flexDirection: 'row', alignItems: 'center', height: 18 },
  mine: {
    height: 10,
    borderTopLeftRadius: radius.pill,
    borderBottomLeftRadius: radius.pill,
  },
  theirs: {
    height: 10,
    borderTopRightRadius: radius.pill,
    borderBottomRightRadius: radius.pill,
    backgroundColor: colors.duelRivalBar,
  },
  marker: { width: 3, height: 18, borderRadius: radius.pill, backgroundColor: colors.text },
  bet: {
    paddingVertical: space.sm + 1,
    paddingHorizontal: space.md,
    borderRadius: radius.tile,
    backgroundColor: colors.duelBet,
  },
  betLabel: { fontFamily: fonts.textSemibold },
}));
