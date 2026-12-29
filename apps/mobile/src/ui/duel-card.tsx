import { formatNumber } from '@forge/shared';
import { Crown } from 'lucide-react-native';
import { View } from 'react-native';

import { Avatar } from './avatar';
import { Text } from './text';
import { iconSize, radius, space } from './theme';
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

/** Duelo: los dos puntajes enfrentados y una barra que se parte según cuánto hizo cada uno. */
export function DuelCard({ title, timeLeft, me, rival, bet }: DuelCardProps) {
  const styles = useStyles();
  const total = me.score + rival.score;
  const share = total > 0 ? me.score / total : 0.5;

  return (
    <View style={styles.duel}>
      <View style={styles.sides}>
        <Side person={me} mine />
        <Side person={rival} />
      </View>
      <View style={styles.bar}>
        <View style={[styles.half, styles.mine, { flex: share }]} />
        <View style={[styles.half, { flex: 1 - share }]} />
      </View>
      <Text variant="bodySm" tone="secondary">
        {[title, timeLeft, bet && `Apuesta: ${bet}`].filter(Boolean).join(' · ')}
      </Text>
    </View>
  );
}

function Side({ person, mine = false }: { person: Duelist; mine?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.side, !mine && styles.right]}>
      <Text variant="timer" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        {formatNumber(person.score)}
      </Text>
      <View style={styles.person}>
        <Avatar name={person.name} uri={person.uri} size={28} />
        <Text variant="cardTitle" numberOfLines={1} style={styles.shrink}>
          {person.name}
        </Text>
        {person.winner ? (
          <View accessible accessibilityLabel="Ganó el duelo">
            <Crown color={colors.fire} fill={colors.fire} size={iconSize.inline} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  duel: { gap: space.md },
  sides: { flexDirection: 'row', gap: space.lg },
  side: { flex: 1, alignItems: 'flex-start', gap: space.xs },
  right: { alignItems: 'flex-end' },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  shrink: { flexShrink: 1 },
  bar: { flexDirection: 'row', gap: 3 },
  half: { height: 6, borderRadius: radius.pill, backgroundColor: colors.thumb },
  mine: { backgroundColor: colors.heat },
}));
