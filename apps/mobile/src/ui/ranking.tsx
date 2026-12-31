import { LinearGradient } from 'expo-linear-gradient';
import { formatNumber } from '@forge/shared';
import { ArrowDown, ArrowUp, Crown } from 'lucide-react-native';
import { useEffect } from 'react';
import { View, type DimensionValue } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { Brasa } from './brasa';
import { Avatar } from './avatar';
import { Bar } from './bar';
import { RowsSkeleton, Skeleton } from './feedback';
import { springs, STAGGER } from './motion';
import { Text } from './text';
import { iconSize, iconStroke, radius, shadow, space } from './theme';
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
      <Text variant="stat" tone="onInk" style={[styles.rank, styles.white]}>
        {formatNumber(rank)}
      </Text>
      <Avatar name={name} uri={uri} />
      <View style={styles.who}>
        <Text variant="cardTitle" tone="onInk" style={styles.white} numberOfLines={1}>
          Tú · {value}
        </Text>
        {detail ? (
          <Text variant="bodySm" tone="onInk" numberOfLines={1} style={[styles.soft, styles.white]}>
            {detail}
          </Text>
        ) : null}
      </View>
      {delta ? (
        <View style={styles.trend}>
          <Trend color="#FFFFFF" size={iconSize.row} strokeWidth={iconStroke.bold} />
          <Text variant="value" tone="onInk" style={styles.white}>
            {Math.abs(delta)}
          </Text>
        </View>
      ) : (
        <Brasa heat="hot" size={42} />
      )}
    </Touch>
  );
}

/** Alto de cada escalón y orden en que se paran: segundo, primero, tercero. */
const STEPS = [
  { place: 1, height: 100, avatar: 60 },
  { place: 0, height: 132, avatar: 84 },
  { place: 2, height: 92, avatar: 60 },
] as const;

/** Los tres primeros, cada uno en su escalón. Suben de atrás para adelante: el primero, al final. */
export function Podium({ top }: { top: readonly RankedPerson[] }) {
  const styles = useStyles();
  return (
    <View style={styles.podium}>
      {top.length > 0
        ? Array.from({ length: 24 }, (_, i) => (
            <View
              pointerEvents="none"
              key={'confetti' + i}
              style={{
                position: 'absolute',
                left: (((i * 43 + 4) % 99) + '%') as DimensionValue,
                top: (i * 31) % 175,
                width: i % 3 === 0 ? 4 : 7,
                height: 3,
                borderRadius: 2,
                opacity: 0.74,
                backgroundColor: ['#FF9140', '#DBAC35', '#AC89FF', '#FFCE92'][i % 4],
                transform: [{ rotate: i * 37 + 'deg' }],
              }}
            />
          ))
        : null}
      {STEPS.map(({ place, height, avatar }) => {
        const person = top[place];
        return person ? (
          <PodiumStep
            key={place}
            person={person}
            height={height}
            avatar={avatar}
            hot={place === 0}
            order={2 - place}
          />
        ) : (
          // El lugar está libre: el escalón frío lo dice mejor que un hueco.
          <View key={place} style={styles.who}>
            <View style={[styles.block, styles.free, { height }]}>
              <Text variant="big" tone="tertiary" maxFontSizeMultiplier={1}>
                {place + 1}
              </Text>
              <Text variant="bodySm" tone="secondary">
                Libre
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

type PodiumStepProps = {
  person: RankedPerson;
  height: number;
  avatar: number;
  hot: boolean;
  order: number;
};

function PodiumStep({
  person: { rank, name, uri, value, onPress },
  height,
  avatar,
  hot,
  order,
}: PodiumStepProps) {
  const styles = useStyles();
  const risen = useSharedValue(0);
  useEffect(() => {
    risen.value = withDelay(order * STAGGER * 2, withSpring(1, springs.drop));
  }, [risen, order]);
  const rise = useAnimatedStyle(() => ({
    opacity: Math.min(1, risen.value * 3),
    transform: [{ translateY: (1 - risen.value) * height }],
  }));

  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={`Puesto ${rank}, ${name}, ${value}`}
      accessibilityHint="Abre su perfil"
      onPress={onPress}
      style={styles.who}
    >
      <Animated.View style={[styles.step, rise]}>
        {hot ? (
          <Crown color="#E99B16" fill="#FFC449" size={26} style={{ marginBottom: -6 }} />
        ) : null}
        <View
          style={{
            padding: 3,
            borderRadius: 70,
            borderWidth: 3,
            borderColor: rank === 1 ? '#FFB01D' : rank === 2 ? '#9BACC9' : '#DE8F5C',
          }}
        >
          <Avatar name={name} uri={uri} size={avatar} />
        </View>
        <Text variant="cardTitle" numberOfLines={1}>
          {name.split(' ')[0]}
        </Text>
        <LinearGradient
          colors={
            rank === 1
              ? ['#FFE68B', '#FFAF2C']
              : rank === 2
                ? ['#F3F9FF', '#C2CDE2']
                : ['#FFE4CB', '#EEB289']
          }
          style={[styles.block, { height }]}
        >
          <Text variant={hot ? 'timer' : 'big'} tone="onHeat" maxFontSizeMultiplier={1}>
            {rank}
          </Text>
          <Text
            variant="cardTitle"
            tone="onHeat"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.1}
          >
            {value}
          </Text>
        </LinearGradient>
      </Animated.View>
    </Touch>
  );
}

/** Los tres primeros y las filas de abajo mientras cargan. */
export function RankingSkeleton() {
  const styles = useStyles();
  return (
    <View style={styles.loading}>
      <View style={styles.podium}>
        {STEPS.map(({ place, height, avatar }) => (
          <View key={place} style={[styles.who, styles.step]}>
            <Skeleton width={avatar} height={avatar} round />
            <Skeleton width="100%" height={height} />
          </View>
        ))}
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
  mine: { backgroundColor: colors.hotSurface },
  // Lugar para dos cifras: así los avatares quedan en columna.
  rank: { minWidth: 24 },
  longRank: { minWidth: 38 },
  who: { flex: 1 },
  bar: { paddingTop: space.sm },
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
    backgroundColor: '#242039',
    boxShadow: shadow.float,
  },
  white: { color: '#fff' },
  soft: { opacity: 0.8 },
  loading: { gap: space.xl },
  // Los escalones suben desde el piso: lo que todavía está abajo no se ve.
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    paddingTop: space.md,
    overflow: 'hidden',
  },
  step: { alignItems: 'center', gap: space.sm },
  block: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: space.xs,
    paddingBottom: space.sm,
    paddingHorizontal: space.sm,
    overflow: 'hidden',
    borderRadius: radius.control,
    borderTopWidth: 3,
    borderTopColor: '#FFFFFF60',
  },
  free: { backgroundColor: colors.control },
}));
