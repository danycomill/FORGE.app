import { LinearGradient } from 'expo-linear-gradient';
import { Crown } from 'lucide-react-native';
import { View } from 'react-native';

import { Avatar } from './avatar';
import { Text } from './text';
import { radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

export type RankedPerson = {
  name: string;
  uri?: string | null;
  subtitle?: string;
  value: string;
};

type RankingRowProps = RankedPerson & {
  rank: number;
  /** Puestos que subiste (+) o bajaste (−) esta semana. */
  delta?: number;
  /** Tu fila: borde naranja y fondo tostado. */
  mine?: boolean;
};

/** Fila de ranking: puesto, avatar, nombre + gym, valor `stat` y tendencia. */
export function RankingRow({
  rank,
  name,
  uri,
  subtitle,
  value,
  delta,
  mine = false,
}: RankingRowProps) {
  const styles = useStyles();

  return (
    <View style={[styles.row, mine && styles.mine]}>
      <Text variant="cardTitle" tone={mine ? 'fire' : 'secondary'} style={styles.rank}>
        #{rank}
      </Text>
      <Avatar name={name} uri={uri} size={40} ring={mine} />
      <View style={styles.who}>
        <Text variant="cardTitle" numberOfLines={1}>
          {name}
        </Text>
        {subtitle ? (
          <Text variant="bodySm" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.value}>
        <Text variant="number" style={styles.valueText}>
          {value}
        </Text>
        {delta ? (
          <Text variant="bodySm" tone={delta > 0 ? 'live' : 'danger'}>
            {delta > 0 ? '▲' : '▼'}
            {Math.abs(delta)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

type PodiumProps = {
  /** Del 1.º al 3.º. */
  top: readonly [RankedPerson, RankedPerson, RankedPerson];
};

/** Podio: 2.º · 1.º · 3.º con bloques oro (degradé), plata y bronce, y corona en el #1. */
export function Podium({ top }: PodiumProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const order = [
    { person: top[1], place: 2, height: 70, colors: [colors.podiumSilver, colors.podiumSilver] },
    { person: top[0], place: 1, height: 100, colors: gradients.podiumGold },
    { person: top[2], place: 3, height: 50, colors: gradients.podiumBronze },
  ] as const;

  return (
    <View style={styles.podium}>
      {order.map(({ person, place, height, colors: blockColors }) => (
        <View key={place} style={styles.step}>
          {place === 1 ? (
            <Crown color={colors.gold} size={size.icon} strokeWidth={2} fill={colors.gold} />
          ) : null}
          <Avatar
            name={person.name}
            uri={person.uri}
            size={place === 1 ? 64 : 52}
            ring={place === 1}
          />
          <Text variant="bodySm" numberOfLines={1}>
            {person.name}
          </Text>
          <Text variant="number" tone={place === 1 ? 'fire' : 'secondary'}>
            {person.value}
          </Text>
          <LinearGradient colors={[...blockColors]} style={[styles.block, { height }]}>
            <Text variant="stat" tone={place === 1 ? 'onAccent' : 'primary'}>
              {place}
            </Text>
          </LinearGradient>
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  mine: { borderColor: colors.fire, backgroundColor: colors.hotSurface },
  rank: { minWidth: 36 },
  who: { flex: 1, gap: 2 },
  value: { alignItems: 'flex-end', gap: 2 },
  valueText: { textAlign: 'right' },
  podium: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  step: { flex: 1, alignItems: 'center', gap: space.xs },
  block: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.xs,
    borderTopLeftRadius: radius.cell + 4,
    borderTopRightRadius: radius.cell + 4,
  },
}));
