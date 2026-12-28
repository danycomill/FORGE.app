import { formatNumber } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronDown, ChevronUp, Crown } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Avatar } from './avatar';
import { Skeleton } from './feedback';
import { Text } from './text';
import { fonts, iconSize, iconStroke, radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Componentes de la pantalla 03 · Ligas (docs/16-design-system.md §6). */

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
  /** Eres tú: fondo tostado, para encontrarte en la lista. */
  mine?: boolean;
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
  onPress,
}: RankingRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const Trend = delta && delta > 0 ? ChevronUp : ChevronDown;
  const moved = movedPlaces(delta);
  const trend = moved && `${delta && delta > 0 ? 'subió' : 'bajó'} ${moved}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[`Puesto ${rank}`, name, subtitle, value, trend]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint="Abre su perfil"
      onPress={onPress}
      style={({ pressed }) => [styles.row, mine && styles.mine, pressed && styles.pressed]}
    >
      <Text
        variant="number"
        tone={mine ? 'amber' : 'secondary'}
        style={[styles.rank, rank > 99 && styles.longRank]}
      >
        {formatNumber(rank)}
      </Text>
      <Avatar name={name} uri={uri} size={36} />
      <View style={styles.who}>
        <Text variant="rowTitle" numberOfLines={1}>
          {name}
        </Text>
        {subtitle ? (
          <Text
            variant="caption"
            tone={mine ? 'onHot' : 'secondary'}
            numberOfLines={1}
            style={styles.regular}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.score}>
        <Text variant="value">{value}</Text>
        {/* Ocupa lo mismo sin tendencia, así los valores quedan en columna. */}
        <View style={styles.trend}>
          {delta ? (
            <Trend
              color={delta > 0 ? colors.live : colors.fire}
              size={iconSize.pill}
              strokeWidth={iconStroke.bold}
            />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

/** Tu semana. Cuántos puestos fueron va en la pastilla: la frase entera no entra a su lado. */
function weekMove(delta: number): string {
  if (delta === 0) return 'Mantienes tu puesto esta semana';
  return `${delta > 0 ? 'Subiste' : 'Bajaste'} esta semana`;
}

/** Tu fila, fija abajo: borde naranja, "#128", "Tú · 47 días" y cuántos puestos te moviste. */
export function MyRankingRow({
  rank,
  name,
  uri,
  subtitle,
  value,
  delta,
  onPress,
}: Omit<RankingRowProps, 'mine'>) {
  const styles = useStyles();
  // Sin la foto de la semana pasada no se sabe cuánto te moviste: va tu gym.
  const detail = delta === null ? subtitle : weekMove(delta);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={['Tu puesto', rank, value, detail, movedPlaces(delta)]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint="Abre tu perfil"
      onPress={onPress}
      style={({ pressed }) => [styles.row, styles.pinned, pressed && styles.pressed]}
    >
      <Text variant="number" tone="amber">
        #{formatNumber(rank)}
      </Text>
      <Avatar name={name} uri={uri} size={38} />
      <View style={styles.who}>
        <Text variant="rowTitle" numberOfLines={1}>
          Tú · {value}
        </Text>
        {detail ? (
          <Text variant="caption" tone="onHot" numberOfLines={1} style={styles.regular}>
            {detail}
          </Text>
        ) : null}
      </View>
      {delta ? (
        <View style={[styles.delta, delta < 0 && styles.deltaDown]}>
          <Text variant="caption" tone={delta > 0 ? 'live' : 'fire'} style={styles.strong}>
            {delta > 0 ? '▲' : '▼'} {Math.abs(delta)}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

type PodiumProps = {
  /** Del primero al tercero; pueden ser menos. En un empate el puesto se repite. */
  top: readonly RankedPerson[];
};

/** De izquierda a derecha: el segundo, el primero y el tercero. */
const PLACES = [1, 0, 2];

type Block = { height: number; stops: 'podiumGold' | 'podiumSilver' | 'podiumBronze' };

const blocks: Record<number, Block> = {
  1: { height: 72, stops: 'podiumGold' },
  2: { height: 50, stops: 'podiumSilver' },
  3: { height: 36, stops: 'podiumBronze' },
};

/** Podio con bloques de oro, plata y bronce, y corona en el #1. */
export function Podium({ top }: PodiumProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.podium}>
      {PLACES.map((place) => {
        const person = top[place];
        const block = person && blocks[person.rank];
        if (!person || !block) return <View key={place} style={styles.step} />;
        const { rank, name, uri, value, onPress } = person;
        const first = rank === 1;
        return (
          <Pressable
            key={place}
            accessibilityRole="button"
            accessibilityLabel={`Puesto ${rank}, ${name}, ${value}`}
            accessibilityHint="Abre su perfil"
            onPress={onPress}
            style={({ pressed }) => [styles.step, pressed && styles.pressed]}
          >
            {first ? (
              <View style={styles.crown}>
                <Crown color={colors.gold} fill={colors.gold} size={iconSize.button} />
              </View>
            ) : null}
            <Avatar name={name} uri={uri} size={first ? 56 : 42} ring={first ? 'gold' : false} />
            <Text variant="bodySm" numberOfLines={1} style={styles.strong}>
              {name}
            </Text>
            <Text
              variant="caption"
              tone={first ? 'amber' : 'secondary'}
              numberOfLines={1}
              style={styles.regular}
            >
              {value}
            </Text>
            <LinearGradient
              colors={gradients[block.stops]}
              style={[styles.block, { height: block.height }]}
            >
              <Text
                variant={first ? 'place' : 'record'}
                tone={first ? 'onAccent' : 'primary'}
                style={!first && styles.runnerUp}
              >
                {rank}
              </Text>
            </LinearGradient>
          </Pressable>
        );
      })}
    </View>
  );
}

/** El podio y las primeras filas mientras cargan. */
export function RankingSkeleton() {
  const styles = useStyles();
  return (
    <View style={styles.loading}>
      <View style={[styles.podium, styles.podiumLoading]}>
        {[2, 1, 3].map((rank) => (
          <View key={rank} style={styles.step}>
            <Skeleton width={rank === 1 ? 56 : 42} height={rank === 1 ? 56 : 42} round />
            <Skeleton width="70%" height={36} />
            <Skeleton height={blocks[rank]?.height} />
          </View>
        ))}
      </View>
      {[4, 5, 6].map((rank) => (
        <Skeleton key={rank} height={52} />
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.row,
    backgroundColor: colors.surface,
  },
  mine: { backgroundColor: colors.hotSurface },
  pinned: {
    paddingVertical: space.md - 1,
    paddingHorizontal: space.lg - 1,
    borderRadius: radius.record,
    borderWidth: 1.5,
    borderColor: colors.fire,
    backgroundColor: colors.hotSurface,
  },
  pressed: { opacity: 0.7 },
  // Lugar para las dos cifras más anchas, o tres: así los avatares quedan en columna.
  rank: { minWidth: 28, marginRight: -space.xs, textAlign: 'center' },
  longRank: { minWidth: 42 },
  who: { flex: 1 },
  regular: { fontFamily: fonts.text },
  strong: { fontFamily: fonts.textSemibold },
  score: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 1 },
  trend: { width: iconSize.pill },
  delta: {
    paddingVertical: 5,
    paddingHorizontal: space.sm + 1,
    borderRadius: radius.pill,
    backgroundColor: colors.liveSurface,
  },
  deltaDown: { backgroundColor: colors.hotSurfaceStrong },
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm + 2,
    paddingHorizontal: space.sm + 2,
  },
  step: { flex: 1, alignItems: 'center', gap: space.xs + 2 },
  crown: { marginBottom: -space.xs / 2 },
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
  loading: { gap: space.xs },
  // La corona no se ve, pero su lugar queda: al llegar los datos nada salta.
  podiumLoading: { height: 204, marginBottom: space.sm },
}));
