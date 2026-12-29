import { formatNumber } from '@forge/shared';
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import { View } from 'react-native';

import { Avatar } from './avatar';
import { Bar } from './bar';
import { RowsSkeleton, Skeleton } from './feedback';
import { Text } from './text';
import { iconSize, iconStroke, radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Componentes de Ligas (docs/16-design-system.md §6). El puesto se lee en el tamaño. */

type RankedPerson = {
  rank: number;
  name: string;
  uri?: string | null;
  /** "187 días", "102,5 kg". */
  value: string;
  /** Abre su perfil. */
  onPress: () => void;
};

/** "14 puestos", para el lector de pantalla. Sin movimiento, nada. */
function movedPlaces(delta: number | null): string | null {
  if (!delta) return null;
  const places = Math.abs(delta);
  return `${places} ${places === 1 ? 'puesto' : 'puestos'}`;
}

type RankingRowProps = RankedPerson & {
  /** Su gym. */
  subtitle: string | null;
  /** Puestos que subió (+) o bajó (−) esta semana. `null` si no se sabe. */
  delta: number | null;
  /** Eres tú: sobre una banda, para encontrarte en la lista. */
  mine?: boolean;
  /** 0 a 1, respecto de quien va primero: dibuja la distancia que los separa. */
  share?: number;
};

/** Fila de ranking: puesto, avatar, nombre + gym, valor y tendencia. */
export function RankingRow({
  rank,
  name,
  uri,
  subtitle,
  value,
  delta,
  mine = false,
  share,
  onPress,
}: RankingRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const Trend = delta && delta > 0 ? ArrowUp : ArrowDown;
  const moved = movedPlaces(delta);
  const trend = moved && `${delta && delta > 0 ? 'subió' : 'bajó'} ${moved}`;

  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      accessibilityLabel={[`Puesto ${rank}`, name, subtitle, value, trend]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint="Abre su perfil"
      onPress={onPress}
      style={[styles.row, mine && styles.mine]}
    >
      <Text
        variant="value"
        tone={mine ? 'primary' : 'tertiary'}
        style={[styles.rank, rank > 99 && styles.longRank]}
      >
        {formatNumber(rank)}
      </Text>
      <Avatar name={name} uri={uri} />
      <View style={styles.who}>
        <Text variant="cardTitle" numberOfLines={1}>
          {name}
        </Text>
        {subtitle ? (
          <Text variant="bodySm" tone="secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        {share === undefined ? null : (
          <View style={styles.bar}>
            <Bar share={share} order={rank - 1} cold={!mine} />
          </View>
        )}
      </View>
      <View style={styles.score}>
        <Text variant="value">{value}</Text>
        {delta ? (
          <View style={styles.trend}>
            <Trend
              color={delta > 0 ? colors.live : colors.textTertiary}
              size={iconSize.pill}
              strokeWidth={iconStroke.bold}
            />
            <Text variant="caption" tone={delta > 0 ? 'live' : 'tertiary'}>
              {Math.abs(delta)}
            </Text>
          </View>
        ) : null}
      </View>
    </Touch>
  );
}

/** Tu semana. Cuántos puestos fueron va al costado: la frase entera no entra a su lado. */
function weekMove(delta: number): string {
  if (delta === 0) return 'Mantienes tu puesto esta semana';
  return `${delta > 0 ? 'Subiste' : 'Bajaste'} esta semana`;
}

/** Tu fila, fija abajo y con los colores dados vuelta: siempre sabes por dónde vas. */
export function MyRankingRow({
  rank,
  name,
  uri,
  subtitle,
  value,
  delta,
  onPress,
}: Omit<RankingRowProps, 'mine'>) {
  const { colors } = useTheme();
  const styles = useStyles();
  // Sin la foto de la semana pasada no se sabe cuánto te moviste: va tu gym.
  const detail = delta === null ? subtitle : weekMove(delta);
  const Trend = delta && delta > 0 ? ArrowUp : ArrowDown;

  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      accessibilityLabel={['Tu puesto', rank, value, detail, movedPlaces(delta)]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint="Abre tu perfil"
      onPress={onPress}
      style={styles.pinned}
    >
      <Text variant="stat" tone="onCream" style={styles.rank}>
        {formatNumber(rank)}
      </Text>
      <Avatar name={name} uri={uri} />
      <View style={styles.who}>
        <Text variant="cardTitle" tone="onCream" numberOfLines={1}>
          Tú · {value}
        </Text>
        {detail ? (
          <Text variant="bodySm" tone="onCream" numberOfLines={1} style={styles.soft}>
            {detail}
          </Text>
        ) : null}
      </View>
      {delta ? (
        <View style={styles.trend}>
          <Trend color={colors.onCream} size={iconSize.row} strokeWidth={iconStroke.bold} />
          <Text variant="value" tone="onCream">
            {Math.abs(delta)}
          </Text>
        </View>
      ) : null}
    </Touch>
  );
}

const LEADER_AVATAR = 96;
const RUNNER_UP_AVATAR = 56;

/** Los tres primeros: quien va adelante ocupa la pantalla y los otros dos lo siguen más chicos. */
export function Podium({ top }: { top: readonly RankedPerson[] }) {
  const styles = useStyles();
  const [leader, ...others] = top;
  if (!leader) return null;
  return (
    <View style={styles.podium}>
      <Touch
        sink="row"
        accessibilityRole="button"
        accessibilityLabel={`Puesto ${leader.rank}, ${leader.name}, ${leader.value}`}
        accessibilityHint="Abre su perfil"
        onPress={leader.onPress}
        style={styles.leader}
      >
        <View style={styles.who}>
          <Text variant="timer" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>
            {leader.value.split(' ')[0]}
            <Text variant="name" tone="secondary">
              {' '}
              {leader.value.split(' ').slice(1).join(' ')}
            </Text>
          </Text>
          <Text variant="name" numberOfLines={1}>
            {leader.name}
          </Text>
          <Text tone="secondary">{leader.rank === 1 ? 'Va primero' : `Puesto ${leader.rank}`}</Text>
        </View>
        <Avatar name={leader.name} uri={leader.uri} size={LEADER_AVATAR} ring />
      </Touch>
      {others.length > 0 ? (
        <View style={styles.others}>
          {others.map(({ rank, name, uri, value, onPress }, index) => (
            <Touch
              key={`${name}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Puesto ${rank}, ${name}, ${value}`}
              accessibilityHint="Abre su perfil"
              onPress={onPress}
              style={styles.other}
            >
              <Avatar name={name} uri={uri} size={RUNNER_UP_AVATAR} />
              <View style={styles.who}>
                <Text variant="cardTitle" numberOfLines={1}>
                  {rank}. {name}
                </Text>
                <Text variant="bodySm" tone="secondary" numberOfLines={1}>
                  {value}
                </Text>
              </View>
            </Touch>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Los tres primeros y las filas de abajo mientras cargan. */
export function RankingSkeleton() {
  const styles = useStyles();
  return (
    <View style={styles.podium}>
      <View style={styles.leader}>
        <View style={[styles.who, styles.lines]}>
          <Skeleton width="62%" height={48} />
          <Skeleton width="48%" height={22} />
        </View>
        <Skeleton width={LEADER_AVATAR} height={LEADER_AVATAR} round />
      </View>
      <RowsSkeleton />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginHorizontal: -space.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.sm,
    borderRadius: radius.control,
  },
  mine: { backgroundColor: colors.control },
  // Lugar para dos cifras: así los avatares quedan en columna.
  rank: { minWidth: 24 },
  longRank: { minWidth: 38 },
  who: { flex: 1 },
  bar: { paddingTop: space.sm },
  lines: { gap: space.md },
  score: { alignItems: 'flex-end' },
  trend: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  pinned: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.surface,
    backgroundColor: colors.cream,
    shadowColor: colors.shadow,
    shadowOpacity: 0.24,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  soft: { opacity: 0.72 },
  podium: { gap: space.xl, paddingBottom: space.sm },
  leader: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  others: { flexDirection: 'row', gap: space.lg },
  other: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
}));
