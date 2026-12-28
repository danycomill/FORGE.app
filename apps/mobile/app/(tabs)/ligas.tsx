import {
  leaderboardMetricPeriods,
  localDate,
  resolveLeaderboardPeriod,
  season,
  seasonDaysLeft,
  weekNumber,
  type Leaderboard,
  type LeaderboardMetric,
  type LeaderboardPeriod,
  type LeaderboardRow,
  type LeaderboardScope,
} from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useScrollToTop } from 'expo-router';
import { Globe, MapPin, Search, Trophy, Users, WifiOff } from 'lucide-react-native';
import { useCallback, useDeferredValue, useRef, useState } from 'react';
import { Pressable, RefreshControl, View, type FlatList } from 'react-native';

import { useDebounced, useNow } from '@/lib/clock';
import {
  howToEnter,
  metricOptions,
  scopeOptions,
  scoreLabel,
  standingsTitle,
  useLeaderboard,
} from '@/lib/leaderboards';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { IconButton, TextLink } from '@/ui/buttons';
import { Card } from '@/ui/card';
import { EmptyState, Toast } from '@/ui/feedback';
import { PagedList } from '@/ui/paged-list';
import { ChipRow } from '@/ui/pill';
import { MyRankingRow, Podium, RankingRow, RankingSkeleton } from '@/ui/ranking';
import { Screen, useBottomSpace } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SeasonBanner } from '@/ui/season-banner';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { fonts, iconSize, radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

const openSearch = () => router.push('/buscar');

/** Lo que muestran de cada persona el podio, las filas y tu fila. */
const person = ({ rank, user, value }: LeaderboardRow, metric: LeaderboardMetric) => ({
  rank,
  name: user.displayName,
  uri: user.avatarUrl,
  value: scoreLabel(metric, value),
  onPress: () => router.push(`/perfil/${user.id}`),
});

/** Ligas (pantalla 03): rankings por métrica y alcance, con tu puesto siempre a la vista (T-24). */
export default function LigasScreen() {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const bottom = useBottomSpace(true);
  const myId = useSession((s) => s.user?.id);
  const [metric, setMetric] = useState<LeaderboardMetric>('streak');
  const [scope, setScope] = useState<LeaderboardScope>('gym');
  const [wanted, setWanted] = useState<LeaderboardPeriod>();
  const period = resolveLeaderboardPeriod(metric, wanted);
  // El botón se marca al tocarlo; la tabla, que tarda más en dibujarse, va detrás.
  const leaderboard = useLeaderboard(
    useDeferredValue(metric),
    useDeferredValue(scope),
    useDeferredValue(period),
  );
  const { data, error, isFetching, isPlaceholderData, refetch } = leaderboard;
  const [pinnedHeight, setPinnedHeight] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  // Tocar la tab estando en ella vuelve arriba.
  const list = useRef<FlatList<LeaderboardRow>>(null);
  useScrollToTop(list);

  // Si el ranking elegido tarda, el anterior se apaga: ya no es lo que dicen los botones.
  const isSlow = useDebounced(isPlaceholderData, 400) && isPlaceholderData;
  const waiting = isSlow && styles.waiting;

  const refresh = async () => {
    setRefreshing(true);
    const result = await refetch();
    if (result.error) setNotice(errorMessage(result.error));
    setRefreshing(false);
  };

  // Lo que está a la vista, que puede ser todavía el ranking anterior.
  const shown = { metric: data?.metric ?? metric, scope: data?.scope ?? scope };
  const title = standingsTitle(scope, data);
  const hasPeople = data !== undefined && data.athletes > 0;

  // Fija mientras no lleguen datos: tocar un botón no vuelve a dibujar todas las filas.
  const renderRow = useCallback(
    ({ item }: { item: LeaderboardRow }) => (
      <View style={waiting}>
        <RankingRow
          {...person(item, shown.metric)}
          subtitle={rowDetail(item, shown.scope)}
          delta={item.rankDelta}
          mine={item.user.id === myId}
        />
      </View>
    ),
    [waiting, shown.metric, shown.scope, myId],
  );

  return (
    <View style={styles.root}>
      <Screen style={styles.screen}>
        <PagedList
          ref={list}
          pages={leaderboard}
          data={data?.rows ?? []}
          keyExtractor={({ user }) => user.id}
          renderItem={renderRow}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottom + (hasPeople ? pinnedHeight + space.md : 0) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.fire}
              colors={[colors.fire]}
              progressBackgroundColor={colors.surfaceRaised}
            />
          }
          ListHeaderComponent={
            <View style={styles.header}>
              <ScreenHeader
                title="Ligas"
                subtitle={title}
                right={
                  <IconButton
                    icon={Search}
                    accessibilityLabel="Buscar personas"
                    onPress={openSearch}
                  />
                }
              />
              <Season />
              <ChipRow options={metricOptions} value={metric} onChange={setMetric} />
              <SegmentedControl options={scopeOptions} value={scope} onChange={setScope} />
              <Context
                title={title}
                scope={shown.scope}
                metric={metric}
                period={period}
                onChangePeriod={setWanted}
              />
              {hasPeople ? (
                <View style={waiting}>
                  <Podium top={data.podium.map((row) => person(row, shown.metric))} />
                </View>
              ) : data ? (
                <NobodyYet data={data} />
              ) : error ? (
                <EmptyState
                  icon={WifiOff}
                  title="No pudimos cargar el ranking"
                  message={errorMessage(error)}
                  action={{
                    label: isFetching ? 'Cargando…' : 'Reintentar',
                    onPress: () => void refetch(),
                  }}
                />
              ) : (
                <RankingSkeleton />
              )}
            </View>
          }
          end={
            hasPeople && data.scope === 'friends' && !isPlaceholderData ? (
              <View style={styles.end}>
                <Text variant="bodySm" tone="secondary">
                  Aquí compites con la gente que sigues.
                </Text>
                <TextLink label="Buscar personas" onPress={openSearch} />
              </View>
            ) : undefined
          }
        />
      </Screen>

      {hasPeople ? (
        <>
          <LinearGradient
            pointerEvents="none"
            colors={gradients.fade}
            locations={[0, 0.3]}
            style={[styles.fade, { height: bottom + pinnedHeight + space.xl }]}
          />
          <View
            style={[styles.pinned, { bottom }]}
            onLayout={({ nativeEvent }) => setPinnedHeight(nativeEvent.layout.height)}
          >
            <View style={waiting}>
              {data.me ? (
                <MyRankingRow
                  {...person(data.me, shown.metric)}
                  subtitle={data.me.gymName}
                  delta={data.me.rankDelta}
                />
              ) : (
                <Card style={styles.absent}>
                  <Text variant="rowTitle">Todavía no estás en este ranking</Text>
                  <Text variant="bodySm" tone="secondary">
                    {howToEnter(data.metric, data.period)}
                  </Text>
                </Card>
              )}
            </View>
          </View>
        </>
      ) : null}
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

/** Su gym. En el ranking de un gym sería el mismo en todas las filas: va su usuario. */
const rowDetail = ({ user, gymName }: LeaderboardRow, scope: LeaderboardScope): string =>
  scope === 'gym' || !gymName ? `@${user.username}` : gymName;

/** Hoy en la zona horaria del teléfono. Se renueva solo si la app queda abierta de un día al otro. */
function useToday(): string {
  const now = useNow(60_000);
  return localDate(new Date(now), Intl.DateTimeFormat().resolvedOptions().timeZone);
}

/** El banner de la temporada. Cuando termina, no está. */
function Season() {
  const daysLeft = seasonDaysLeft(useToday());
  if (daysLeft === null) return null;
  return (
    <SeasonBanner
      title={`Temporada ${season.number} · ${season.name}`}
      message="Súbete al podio de tu gym antes del cierre"
      daysLeft={daysLeft}
    />
  );
}

const scopeIcons = { friends: Users, gym: MapPin, city: MapPin, country: MapPin, world: Globe };

const periodOptions = [
  { value: 'all_time', label: 'Siempre', accessibilityLabel: 'De siempre' },
  { value: 'week', label: 'Semana', accessibilityLabel: 'Esta semana' },
] as const;

type ContextProps = {
  /** "Buenos Aires · 41.902 atletas". */
  title: string;
  scope: LeaderboardScope;
  metric: LeaderboardMetric;
  period: LeaderboardPeriod;
  onChangePeriod: (period: LeaderboardPeriod) => void;
};

/** De quiénes y de cuándo es la tabla. En las métricas con dos períodos, se elige acá. */
function Context({ title, scope, metric, period, onChangePeriod }: ContextProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const today = useToday();
  const Icon = scopeIcons[scope];

  return (
    <View style={styles.context}>
      <View style={styles.place}>
        <Icon color={colors.textSecondary} size={iconSize.pill} />
        <Text variant="bodySm" tone="secondary" numberOfLines={1} style={styles.shrink}>
          {title}
        </Text>
      </View>
      {leaderboardMetricPeriods[metric].length > 1 ? (
        periodOptions.map(({ value, label, accessibilityLabel }) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ selected: value === period }}
            hitSlop={{ top: 12, bottom: 12, left: 4, right: 4 }}
            onPress={() => onChangePeriod(value)}
          >
            <Text
              variant="bodySm"
              tone={value === period ? 'primary' : 'tertiary'}
              style={value === period && styles.selected}
            >
              {label}
            </Text>
          </Pressable>
        ))
      ) : (
        <Text variant="bodySm" tone="tertiary">
          Semana {weekNumber(today)}
        </Text>
      )}
    </View>
  );
}

/** La tabla vacía: falta un dato en tu perfil o todavía nadie tiene marca. */
function NobodyYet({ data: { scope, scopeName, metric, period } }: { data: Leaderboard }) {
  const hasGym = useSession((s) => s.user?.gymId != null);
  const isPlace = scope === 'city' || scope === 'country';

  // La ciudad y el país salen del gym: con elegirlo alcanza para los tres.
  if (scopeName === null && (scope === 'gym' || (isPlace && !hasGym))) {
    return (
      <EmptyState
        icon={MapPin}
        title="Elige tu gym"
        message={
          isPlace
            ? 'De ahí salen tu ciudad y tu país, para compararte con la gente de cerca.'
            : 'Así te comparas con la gente que entrena donde entrenas tú.'
        }
        action={{ label: 'Elegir mi gym', onPress: () => router.push('/ajustes/gym') }}
      />
    );
  }
  if (scopeName === null && isPlace) {
    return (
      <EmptyState
        icon={MapPin}
        title={scope === 'city' ? 'Falta tu ciudad' : 'Falta tu país'}
        message={`${scope === 'city' ? 'Complétala' : 'Complétalo'} en tu perfil para compararte con la gente de cerca.`}
        action={{ label: 'Completar mi perfil', onPress: () => router.push('/ajustes/perfil') }}
      />
    );
  }
  return (
    <EmptyState
      icon={Trophy}
      title={period === 'week' ? 'Nadie tiene marca esta semana' : 'Nadie tiene marca todavía'}
      message={howToEnter(metric, period)}
    />
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  shrink: { flexShrink: 1 },
  // La lista ocupa toda la pantalla: el margen va adentro y se puede deslizar desde el borde.
  screen: { paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0 },
  list: { gap: space.xs, paddingTop: space.lg, paddingHorizontal: space.xl },
  header: { gap: space.md, paddingBottom: space.sm },
  waiting: { opacity: 0.4 },
  context: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  place: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  selected: { fontFamily: fonts.textSemibold },
  end: { alignItems: 'center', gap: space.xs, paddingVertical: space.md },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // Con fondo: al apagarse tu fila no se ven las de atrás.
  pinned: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    borderRadius: radius.record,
    backgroundColor: colors.bg,
  },
  absent: { gap: space.xs, paddingVertical: space.md },
}));
