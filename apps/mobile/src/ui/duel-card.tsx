import { Crown, Swords } from 'lucide-react-native';
import { View } from 'react-native';

import { Avatar } from './avatar';
import { Card } from './card';
import { Text } from './text';
import { radius, size, space } from './theme';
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

/** Duelo: eyebrow + tiempo, VS con dos avatares, puntajes, barra dividida y apuesta (pantalla 04). */
export function DuelCard({ title, timeLeft, me, rival, bet }: DuelCardProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const total = me.score + rival.score;
  const share = total > 0 ? me.score / total : 0.5;

  return (
    <Card hot>
      <View style={styles.header}>
        <View style={styles.eyebrow}>
          <Swords color={colors.fire} size={size.iconSm} strokeWidth={2} />
          <Text variant="label" tone="fire">
            Duelo · {title}
          </Text>
        </View>
        {timeLeft ? (
          <Text variant="bodySm" tone="secondary">
            {timeLeft}
          </Text>
        ) : null}
      </View>

      <View style={styles.vs}>
        <Side person={me} />
        <Text variant="name" tone="tertiary">
          VS
        </Text>
        <Side person={rival} />
      </View>

      <View style={styles.bar}>
        <View style={[styles.mine, { flex: share }]} />
        <View style={[styles.theirs, { flex: 1 - share }]} />
      </View>

      {bet ? (
        <Text variant="bodySm" tone="secondary">
          Apuesta: {bet}
        </Text>
      ) : null}
    </Card>
  );
}

function Side({ person }: { person: Duelist }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.side}>
      <View>
        <Avatar name={person.name} uri={person.uri} size={52} />
        {person.winner ? (
          <View accessible accessibilityLabel="Ganó el duelo" style={styles.crown}>
            <Crown color={colors.gold} fill={colors.gold} size={size.iconSm} strokeWidth={2} />
          </View>
        ) : null}
      </View>
      <Text variant="bodySm" numberOfLines={1}>
        {person.name}
      </Text>
      <Text variant="stat">{person.score}</Text>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  vs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  side: { flex: 1, alignItems: 'center', gap: space.xs },
  crown: {
    position: 'absolute',
    top: -6,
    right: -8,
    padding: space.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.hotSurfaceStrong,
  },
  bar: {
    flexDirection: 'row',
    height: 8,
    gap: 3,
    overflow: 'hidden',
    borderRadius: radius.pill,
  },
  mine: { borderRadius: radius.pill, backgroundColor: colors.fire },
  theirs: { borderRadius: radius.pill, backgroundColor: colors.track },
}));
