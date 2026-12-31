import { Ripples } from '@/ui/ripples';
import {
  leaderboardMetricPeriods,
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
import { Check, ChevronDown, Search } from 'lucide-react-native';
import { useCallback, useDeferredValue, useRef, useState } from 'react';
import { RefreshControl, ScrollView, useWindowDimensions, View, type FlatList } from 'react-native';

import { useDebounced, useToday } from '@/lib/clock';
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
import { Avatar } from '@/ui/avatar';
import { IconButton, TextLink } from '@/ui/buttons';
import { Card } from '@/ui/card';
import { Emblem } from '@/ui/emblem';
import { BottomSheet, EmptyState, Toast } from '@/ui/feedback';
import { PagedList } from '@/ui/paged-list';
import { MyRankingRow, Podium, RankingRow, RankingSkeleton } from '@/ui/ranking';
import { Screen, useBottomSpace } from '@/ui/screen';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { iconSize, iconStroke, radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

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

  const best = data?.podium[0]?.value;

  // Fija mientras no lleguen datos: tocar un botón no vuelve a dibujar todas las filas.
  const renderRow = useCallback(
    ({ item }: { item: LeaderboardRow }) => (
      <View style={waiting}>
        <RankingRow
          {...person(item, shown.metric)}
          subtitle={rowDetail(item, shown.scope)}
          delta={item.rankDelta}
          mine={item.user.id === myId}
          share={best ? item.value / best : undefined}
        />
      </View>
    ),
    [waiting, shown.metric, shown.scope, myId, best],
  );

  return (
    <View style={styles.root}>
      <Screen sky="league" style={styles.screen}>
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
              progressBackgroundColor={colors.control}
            />
          }
          ListHeaderComponent={
            <View style={styles.header}>
              <MetricPicker value={metric} onChange={setMetric} />
              <SegmentedControl options={scopeOptions} value={scope} onChange={setScope} />
              <Context title={title} metric={metric} period={period} onChangePeriod={setWanted} />
              {hasPeople ? (
                <View style={waiting}>
                  <Podium top={data.podium.map((row) => person(row, shown.metric))} />
                </View>
              ) : data ? (
                <NobodyYet data={data} />
              ) : error ? (
                <EmptyState
                  broken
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
            hasPeople && data.rows.length === 0 && !isPlaceholderData ? (
              <Chase data={data} />
            ) : hasPeople && data.scope === 'friends' && !isPlaceholderData ? (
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
                  <Text variant="cardTitle">Todavía no estás en este ranking</Text>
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

/**
 * Con pocos en la tabla no hay filas debajo del podio: va a quién tienes adelante y quién te
 * sigue, que es lo que se mira en una liga chica.
 */
function Chase({ data: { podium, me, metric } }: { data: Leaderboard }) {
  const styles = useStyles();
  const at = podium.findIndex(({ user }) => user.id === me?.user.id);
  const ahead = at > 0 ? podium[at - 1] : undefined;
  const behind = at >= 0 ? podium[at + 1] : undefined;
  const gap = (a: LeaderboardRow, b: LeaderboardRow) => scoreLabel(metric, a.value - b.value);
  const line = (rival: LeaderboardRow, text: string) => (
    <Touch
      key={rival.user.id}
      sink="row"
      accessibilityRole="button"
      accessibilityHint="Abre su perfil"
      onPress={() => router.push(`/perfil/${rival.user.id}`)}
      style={styles.rival}
    >
      <Avatar name={rival.user.displayName} uri={rival.user.avatarUrl} />
      <Text variant="cardTitle" style={styles.flex}>
        {text}
      </Text>
    </Touch>
  );
  return (
    <View style={styles.end}>
      {me && ahead
        ? line(
            ahead,
            ahead.value === me.value
              ? `Empatas con ${ahead.user.displayName}`
              : `Te faltan ${gap(ahead, me)} para alcanzar a ${ahead.user.displayName}`,
          )
        : null}
      {me && behind
        ? line(
            behind,
            behind.value === me.value
              ? `${behind.user.displayName} te empató`
              : `Le sacas ${gap(me, behind)} a ${behind.user.displayName}`,
          )
        : null}
      <TextLink label="Buscar personas" onPress={openSearch} />
    </View>
  );
}

/** Su gym. En el ranking de un gym sería el mismo en todas las filas: va su usuario. */
const rowDetail = ({ user, gymName }: LeaderboardRow, scope: LeaderboardScope): string =>
  scope === 'gym' || !gymName ? `@${user.username}` : gymName;

/** Hoy en la zona horaria del teléfono. Se renueva solo si la app queda abierta de un día al otro. */
/** Qué se compara: es el título de la pantalla, y tocarlo abre todas las tablas. */
function MetricPicker({
  value,
  onChange,
}: {
  value: LeaderboardMetric;
  onChange: (metric: LeaderboardMetric) => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const current = metricOptions.find((option) => option.value === value);

  return (
    <View style={styles.top}>
      <Touch
        sink="row"
        accessibilityRole="button"
        accessibilityLabel={`Liga de ${current?.accessibilityLabel ?? current?.label}. Cambiar`}
        onPress={() => setOpen(true)}
        style={styles.metric}
      >
        <Text variant="title" numberOfLines={1} style={styles.shrink}>
          {current?.label}
        </Text>
        <View style={styles.chevron}>
          <ChevronDown color={colors.text} size={iconSize.row} strokeWidth={iconStroke.bold} />
        </View>
      </Touch>
      <IconButton icon={Search} accessibilityLabel="Buscar personas" onPress={openSearch} />
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Ligas">
        <ScrollView style={{ maxHeight: height * 0.7 }} showsVerticalScrollIndicator={false}>
          {metricOptions.map(({ value: option, label, art, camera, accessibilityLabel }) => (
            <Touch
              key={option}
              sink="row"
              accessibilityRole="radio"
              accessibilityLabel={accessibilityLabel ?? label}
              accessibilityState={{ checked: option === value }}
              onPress={() => {
                onChange(option);
                setOpen(false);
              }}
              style={styles.option}
            >
              <Emblem name={art} size={40} />
              <Text variant="cardTitle" tone={option === value ? 'primary' : 'secondary'}>
                {label}
              </Text>
              {camera ? (
                <Text variant="caption" tone="secondary">
                  Con cámara
                </Text>
              ) : null}
              <View style={styles.flex} />
              {option === value ? <Check color={colors.text} size={iconSize.button} /> : null}
            </Touch>
          ))}
        </ScrollView>
      </BottomSheet>
    </View>
  );
}

const periodOptions = [
  { value: 'all_time', label: 'De siempre' },
  { value: 'week', label: 'Esta semana' },
] as const;

type ContextProps = {
  /** "Buenos Aires · 41.902 atletas". */
  title: string;
  metric: LeaderboardMetric;
  period: LeaderboardPeriod;
  onChangePeriod: (period: LeaderboardPeriod) => void;
};

/** De quiénes y de cuándo es la tabla, y qué está en juego. Con dos períodos, se cambia acá. */
function Context({ title, metric, period, onChangePeriod }: ContextProps) {
  const styles = useStyles();
  const today = useToday();
  const daysLeft = seasonDaysLeft(today);
  const other = periodOptions.find(({ value }) => value !== period);
  const current = periodOptions.find(({ value }) => value === period);
  const canChange = leaderboardMetricPeriods[metric].length > 1;

  return (
    <View style={styles.context}>
      {daysLeft === null ? null : (
        <LinearGradient
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          colors={['#34205E', '#53339B', '#8553EB']}
          style={styles.season}
        >
          <Ripples />
          <View style={styles.flex}>
            <Text
              variant="caption"
              style={{
                color: '#fff',
                textTransform: 'uppercase',
                letterSpacing: 1,
                fontWeight: '800',
              }}
            >
              Temporada {season.number} / {season.name}
            </Text>
            <Text variant="title" style={{ color: '#fff' }}>
              {daysLeft} {daysLeft === 1 ? 'día' : 'días'}
            </Text>
            <Text variant="label" style={{ color: '#FFE9B6' }}>
              para subirte al podio
            </Text>
          </View>
          <Emblem name="cup" size={98} bare />
        </LinearGradient>
      )}
      <View style={styles.scopeLine}>
        <Text variant="label" style={styles.flex}>
          {title}
        </Text>
        <Text variant="bodySm" tone="secondary">
          {canChange ? current?.label : 'Semana ' + weekNumber(today)}
        </Text>
      </View>
      {canChange && other ? (
        <TextLink label={other.label} onPress={() => onChangePeriod(other.value)} />
      ) : null}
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
        title={scope === 'city' ? 'Falta tu ciudad' : 'Falta tu país'}
        message={`${scope === 'city' ? 'Complétala' : 'Complétalo'} en tu perfil para compararte con la gente de cerca.`}
        action={{ label: 'Completar mi perfil', onPress: () => router.push('/ajustes/perfil') }}
      />
    );
  }
  return (
    <EmptyState
      title={period === 'week' ? 'Nadie tiene marca esta semana' : 'Nadie tiene marca todavía'}
      message={howToEnter(metric, period)}
    />
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  // La lista ocupa toda la pantalla: el margen va adentro y se puede deslizar desde el borde.
  screen: { paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0 },
  list: { paddingTop: space.lg, paddingHorizontal: space.xl },
  header: { gap: space.lg, paddingBottom: space.sm },
  waiting: { opacity: 0.4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  metric: {
    flex: 1,
    minHeight: size.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  chevron: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  option: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md },
  context: { alignItems: 'flex-end', gap: space.xs },
  scopeLine: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    marginTop: space.sm,
  },
  season: {
    overflow: 'hidden',
    paddingVertical: 6,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.lg,
    gap: space.md,
    borderRadius: 22,
  },
  rival: {
    alignSelf: 'stretch',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  end: { alignItems: 'flex-start', gap: space.md, paddingVertical: space.lg },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  pinned: { position: 'absolute', left: space.lg, right: space.lg },
  absent: { gap: space.xs },
}));
