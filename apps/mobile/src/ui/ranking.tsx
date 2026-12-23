import { formatNumber } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown, ChevronUp, Crown } from 'lucide-react-native';
import { View } from 'react-native';

import { Avatar } from './avatar';
import { Text } from './text';
import { fonts, iconSize, iconStroke, radius, space } from './theme';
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
  /** Tu fila: borde naranja, fondo tostado y cuántos puestos te moviste. */
  mine?: boolean;
};

/** Cómo lee la tendencia un lector de pantalla. */
function deltaLabel(delta: number): string | null {
  if (delta === 0) return null;
  const places = Math.abs(delta);
  return `${delta > 0 ? 'subió' : 'bajó'} ${places} ${places === 1 ? 'puesto' : 'puestos'}`;
}

/** Fila de ranking: puesto, avatar, nombre + gym, valor y tendencia (pantalla 03). */
export function RankingRow({
  rank,
  name,
  uri,
  subtitle,
  value,
  delta = 0,
  mine = false,
}: RankingRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const Trend = delta > 0 ? ChevronUp : ChevronDown;

  return (
    <View
      accessible
      accessibilityLabel={[`Puesto ${rank}`, name, subtitle, value, deltaLabel(delta)]
        .filter(Boolean)
        .join(', ')}
      style={[styles.row, mine && styles.mine]}
    >
      <Text variant="number" tone={mine ? 'amber' : 'secondary'} style={styles.rank}>
        {mine ? '#' : ''}
        {formatNumber(rank)}
      </Text>
      <Avatar name={name} uri={uri} size={mine ? 38 : 36} />
      <View style={styles.who}>
        <Text variant="rowTitle" numberOfLines={1}>
          {mine ? `${name} · ${value}` : name}
        </Text>
        {subtitle ? (
          <Text
            variant="caption"
            tone={mine ? 'onHot' : 'secondary'}
            numberOfLines={1}
            style={styles.subtitle}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {mine ? null : <Text variant="value">{value}</Text>}
      {mine && delta !== 0 ? (
        <View style={[styles.delta, delta < 0 && styles.deltaDown]}>
          <Text variant="caption" tone={delta > 0 ? 'live' : 'fire'} style={styles.deltaText}>
            {delta > 0 ? '▲' : '▼'} {Math.abs(delta)}
          </Text>
        </View>
      ) : null}
      {mine ? null : (
        // Ocupa lo mismo sin tendencia, así los valores quedan en columna.
        <View style={styles.trend}>
          {delta !== 0 ? (
            <Trend
              color={delta > 0 ? colors.live : colors.fire}
              size={iconSize.inline}
              strokeWidth={iconStroke.bold}
            />
          ) : null}
        </View>
      )}
    </View>
  );
}

type PodiumProps = {
  /** Del 1.º al 3.º. */
  top: readonly [RankedPerson, RankedPerson, RankedPerson];
};

/** Podio: 2.º · 1.º · 3.º con bloques de oro, plata y bronce, y corona en el #1 (pantalla 03). */
export function Podium({ top }: PodiumProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const steps = [
    { person: top[1], place: 2, height: 50, stops: gradients.podiumSilver },
    { person: top[0], place: 1, height: 72, stops: gradients.podiumGold },
    { person: top[2], place: 3, height: 36, stops: gradients.podiumBronze },
  ] as const;

  return (
    <View style={styles.podium}>
      {steps.map(({ person, place, height, stops }) => {
        const first = place === 1;
        return (
          <View
            key={place}
            accessible
            accessibilityLabel={`Puesto ${place}, ${person.name}, ${person.value}`}
            style={styles.step}
          >
            {first ? <Crown color={colors.gold} fill={colors.gold} size={iconSize.tile} /> : null}
            <Avatar
              name={person.name}
              uri={person.uri}
              size={first ? 56 : 42}
              ring={first ? 'gold' : false}
            />
            <Text variant="rowTitle" numberOfLines={1}>
              {person.name}
            </Text>
            <Text
              variant="caption"
              tone={first ? 'amber' : 'secondary'}
              numberOfLines={1}
              style={styles.subtitle}
            >
              {person.value}
            </Text>
            <LinearGradient colors={stops} style={[styles.block, { height }]}>
              <Text
                variant={first ? 'place' : 'record'}
                tone={first ? 'onAccent' : 'primary'}
                style={!first && styles.runnerUp}
              >
                {place}
              </Text>
            </LinearGradient>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
    paddingLeft: space.md,
    paddingRight: space.md,
    borderRadius: radius.row,
    backgroundColor: colors.surface,
  },
  mine: {
    paddingVertical: space.md,
    paddingHorizontal: space.lg - 1,
    borderRadius: radius.record,
    borderWidth: 1.5,
    borderColor: colors.fire,
    backgroundColor: colors.hotSurface,
  },
  // Lugar para dos cifras: los avatares no se corren al pasar del 9 al 10.
  rank: { minWidth: 24, textAlign: 'center' },
  who: { flex: 1 },
  subtitle: { fontFamily: fonts.text },
  trend: { width: 16, marginLeft: -space.xs - 1 },
  delta: {
    paddingVertical: 5,
    paddingHorizontal: space.sm + 1,
    borderRadius: radius.pill,
    backgroundColor: colors.liveSurface,
  },
  deltaDown: { backgroundColor: colors.hotSurfaceStrong },
  deltaText: { fontFamily: fonts.textSemibold },
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm + 2,
    paddingHorizontal: space.sm + 2,
  },
  step: { flex: 1, alignItems: 'center', gap: space.xs },
  block: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: radius.stat,
    borderTopRightRadius: radius.stat,
    borderBottomLeftRadius: radius.podiumFoot,
    borderBottomRightRadius: radius.podiumFoot,
  },
  runnerUp: { opacity: 0.85 },
}));
