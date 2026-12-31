import { Ripples } from '@/ui/ripples';
import art_map from '../../assets/forge/map.png';
import {
  formatNumber,
  isInTerritory,
  type Coordinates,
  type GymWar,
  type RunLeagueBoard,
  type TerritoryMap as TerritoryMapData,
  type TerritoryWorld,
} from '@forge/shared';
import { router, useIsFocused } from 'expo-router';
import {
  ChevronRight,
  Map as MapIcon,
  Footprints,
  Globe,
  History,
  LocateFixed,
  Shield,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '@/lib/clock';
import { plural } from '@/lib/labels';
import { useIslandVisible } from '@/lib/live';
import { currentLocation } from '@/lib/location';
import { errorMessage } from '@/lib/query';
import { useRun } from '@/lib/run';
import { useSession } from '@/lib/session';
import {
  formatArea,
  formatKm,
  isTooFar,
  leagueLabels,
  useGymWar,
  useMyTerritory,
  useRunLeague,
  useTerritoryMap,
  useTerritoryWorld,
  type MapBox,
} from '@/lib/territory';
import { useUserProfile } from '@/lib/users';
import { Avatar } from '@/ui/avatar';
import { IconButton } from '@/ui/buttons';
import { Bar } from '@/ui/bar';
import { Card } from '@/ui/card';
import { BottomSheet, EmptyState, Retry, RowsSkeleton, Toast } from '@/ui/feedback';
import { Image } from 'react-native';
import { Emblem, type EmblemName } from '@/ui/emblem';
import { ISLAND_SPACE } from '@/ui/island';
import { PrimaryButton } from '@/ui/primary-button';
import { Podium, RankingRow } from '@/ui/ranking';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { TerritoryMap, type MapArea, type MapSpot } from '@/ui/territory-map';
import { Text } from '@/ui/text';
import { iconSize, radius, size, space, territoryColors } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

type Tab = 'map' | 'league' | 'gyms';

const tabs: readonly { value: Tab; label: string }[] = [
  { value: 'map', label: 'Mapa' },
  { value: 'league', label: 'Liga' },
  { value: 'gyms', label: 'Gyms' },
];

/** Un lugar y qué tan cerca. */
type Place = Coordinates & { zoom: number };
/** El mundo entero: donde abre el mapa de quien no tiene gym ni dio la ubicación. */
const worldView = { lat: 8, lng: -30, zoom: 0.6 };
const CITY = 13;
/** Al tocar un lugar desde lejos se ve la ciudad entera, con sus territorios. */
const TOWN = 11.6;
/** Un punto que junta varios lugares se abre de a tres niveles. */
const CLOSER = 2.6;
/** Lo que ocupa cada punto con su cara y su etiqueta. */
const SPOT_ROOM = 86;
/** Con más caras, el mapa se tapa: solo los territorios más grandes. */
const MAX_FACES = 15;
/** Los que se paran en el podio: el resto va en la lista. */
const PODIUM = 3;
const TROPHY = 112;
/** Más chico que esto, la cara taparía el territorio entero. */
const MIN_FACE_AREA_M2 = 30_000;
/** Las migas que deja un robo no se dibujan. */
const MIN_AREA_M2 = 3000;

const areaKey = ({ ownerId, center }: TerritoryMapData['territories'][number]) =>
  `${ownerId}:${center.lat}:${center.lng}`;

/** Quién tiene cada color. Se reparten en orden: las primeras ocho personas no repiten. */
const colorOwners = new Map<string, string>();
function colorOf(ownerId: string): string {
  const color =
    colorOwners.get(ownerId) ?? territoryColors[colorOwners.size % territoryColors.length]!;
  colorOwners.set(ownerId, color);
  return color;
}

/** Arena: Territorio, el juego de conquistar la ciudad corriendo (T-30, T-31). */
export default function ArenaScreen() {
  const { scheme, colors } = useTheme();
  const sea = scheme === 'light' ? '#08665D' : '#96F4DC';
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('map');
  const { data: mine } = useMyTerritory();
  const isRunning = useRun((s) => s.active !== null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const run = (
    <PrimaryButton
      heat
      icon={Footprints}
      label={isRunning ? 'Volver a la carrera' : 'Salir a correr'}
      onPress={() => router.push('/correr')}
    />
  );

  const header = (
    <>
      <ScreenHeader
        title="Territorio"
        right={
          <IconButton
            icon={History}
            accessibilityLabel="Mis carreras"
            onPress={() => router.push('/carreras')}
          />
        }
      />
      <View style={styles.summary}>
        {mine ? (
          <>
            <View style={styles.metric}>
              <MapIcon size={18} color={sea} />
              <Text variant="label" style={{ color: sea }}>
                {formatArea(mine.areaM2)} tuyos
              </Text>
            </View>
            <View style={styles.metric}>
              <Footprints size={18} color={sea} />
              <Text variant="label" style={{ color: sea }}>
                {formatKm(mine.weekDistanceM)} esta semana
              </Text>
            </View>
          </>
        ) : (
          <Text style={{ color: sea }}>Corre y haz tuya la ciudad</Text>
        )}
      </View>
      <SegmentedControl options={tabs} value={tab} onChange={setTab} />
    </>
  );

  if (tab !== 'map') {
    return (
      <Screen sky="field">
        {header}
        <View style={styles.flex}>{tab === 'league' ? <League /> : <Gyms />}</View>
        {run}
      </Screen>
    );
  }
  // El mapa es la pantalla: llega a los bordes y todo lo demás flota encima.
  return (
    <View style={styles.root}>
      <View style={[styles.map, { bottom: insets.bottom + size.tabBar }]}>
        <CityMap top={headerHeight}>{run}</CityMap>
      </View>
      <View
        pointerEvents="box-none"
        onLayout={({ nativeEvent }) => setHeaderHeight(nativeEvent.layout.height)}
        style={[styles.header, { paddingTop: insets.top + space.lg }]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={scheme === 'light' ? ['#C6F4E6', '#EBF6F3'] : ['#10332F', colors.bg]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerFade}
        />
        {header}
      </View>
    </View>
  );
}

// ─── Mapa ───────────────────────────────────────────────────────────────────────

type CityMapProps = {
  /** Hasta dónde tapa la cabecera. */
  top: number;
  /** El botón de correr, que va abajo de todo. */
  children: ReactNode;
};

function CityMap({ top, children }: CityMapProps) {
  const island = useIslandVisible();
  const { colors } = useTheme();
  const styles = useStyles();
  const isFocused = useIsFocused();
  const myId = useSession((s) => s.user?.id);
  const { data: profile } = useUserProfile(myId);
  const { data: mine } = useMyTerritory();
  const { width } = useWindowDimensions();
  const [here, setHere] = useState<Coordinates | null>(null);
  const [box, setBox] = useState<MapBox | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  const far = box !== null && isTooFar(box);
  const near = useTerritoryMap(box);
  const world = useTerritoryWorld(box);
  const { error, isFetching, refetch } = far ? world : near;
  const data = far ? undefined : near.data;
  const [view, setView] = useState<Place | null>(null);
  const [trip, setTrip] = useState(0);
  const [listing, setListing] = useState(false);
  const go = (next: Place) => {
    setView(next);
    setTrip((count) => count + 1);
    setSelected(null);
  };
  const now = useNow(60_000);

  // El mapa abre donde está la persona: el permiso se pide acá, que es donde se entiende para qué.
  useEffect(() => {
    let current = true;
    void currentLocation({ ask: true, rough: true }).then((location) => {
      if (current && location) setHere(location);
    });
    return () => {
      current = false;
    };
  }, []);

  const locate = async () => {
    const location = await currentLocation({ ask: true, rough: true });
    if (location) {
      setHere(location);
      go({ ...location, zoom: CITY });
    } else setNotice('No pudimos encontrarte. Revisa el permiso de ubicación.');
  };

  const areas = useMemo<MapArea[]>(() => {
    const owners = new Map(data?.owners.map((owner) => [owner.id, owner]));
    const visible = (data?.territories ?? []).filter((item) => item.areaM2 >= MIN_AREA_M2);
    return visible.map((item, index) => {
      const { ownerId, rings, heat, center: middle } = item;
      const face =
        index < MAX_FACES && item.areaM2 >= MIN_FACE_AREA_M2 ? owners.get(ownerId) : undefined;
      return {
        key: areaKey(item),
        rings,
        heat,
        center: middle,
        color: ownerId === myId ? colors.fire : colorOf(ownerId),
        ...(face && { face: { name: face.displayName, uri: face.avatarUrl } }),
      };
    });
  }, [data, myId, colors]);

  const spots = useMemo<MapSpot[]>(() => {
    if (!box || !far || !world.data) return [];
    const perDegree = width / (box.maxLng - box.minLng);
    const drawn: { x: number; y: number }[] = [];
    const owners = new Map(world.data.owners.map((owner) => [owner.id, owner]));
    return world.data.spots.flatMap(({ center: middle, leaderId, areaM2, people }) => {
      const leader = owners.get(leaderId);
      if (!leader) return [];
      const areaLabel = formatArea(areaM2);
      // Vienen del más grande al más chico: el que choca con uno ya dibujado queda en un punto.
      const x = middle.lng * perDegree;
      const y = Math.asinh(Math.tan((middle.lat * Math.PI) / 180)) * (180 / Math.PI) * perDegree;
      const dot = drawn.some((other) => Math.hypot(other.x - x, other.y - y) < SPOT_ROOM);
      if (!dot) drawn.push({ x, y });
      return [
        {
          key: `${middle.lat}:${middle.lng}`,
          center: middle,
          areaM2,
          areaLabel,
          people,
          dot,
          color: leaderId === myId ? colors.fire : colorOf(leaderId),
          face: { name: leader.displayName, uri: leader.avatarUrl },
          label: `${areaLabel} conquistados. Manda ${leader.displayName}. Acercar`,
        },
      ];
    });
  }, [box, width, far, world.data, myId, colors]);

  const inView = useMemo(
    () => ranking(far ? world.data : near.data, far),
    [far, world.data, near.data],
  );

  const area = data?.territories.find((item) => areaKey(item) === selected);
  const owner = data?.owners.find(({ id }) => id === area?.ownerId);
  const home = here ?? (profile?.gym ? { lat: profile.gym.lat, lng: profile.gym.lng } : null);
  const { zoom, ...center } = view ?? (home ? { ...home, zoom: CITY } : worldView);
  const shieldHours = mine?.shieldedUntil
    ? Math.ceil((Date.parse(mine.shieldedUntil) - now) / 3_600_000)
    : 0;

  return (
    <View style={styles.flex}>
      <Toast message={notice ?? ''} tone="error" visible={notice !== null} onHide={hideNotice} />
      {/* Espera al perfil para abrir en su gym y no saltar de una ciudad a otra. */}
      {profile && isFocused ? (
        <TerritoryMap
          style={styles.city}
          center={center}
          zoom={zoom}
          trip={trip}
          spots={spots}
          onSpot={(key) => {
            const index = spots.findIndex((spot) => spot.key === key);
            const spot = world.data?.spots[index];
            if (!spot || !box) return;
            const now = Math.log2(275 / (box.maxLng - box.minLng));
            go({ ...spot.center, zoom: spot.places === 1 ? TOWN : Math.min(TOWN, now + CLOSER) });
          }}
          areas={areas}
          selected={selected}
          showUser={here !== null}
          onMove={setBox}
          onPress={(point) => {
            const pressed = data?.territories.find(({ rings }) => isInTerritory(point, rings));
            const key = pressed ? areaKey(pressed) : null;
            setSelected(key === selected ? null : key);
          }}
        />
      ) : (
        <View style={styles.flex} />
      )}
      <View style={[styles.top, { top: top + space.md }]} pointerEvents="box-none">
        {shieldHours > 0 ? (
          <View style={styles.legend}>
            <Shield color={colors.ice} size={iconSize.inline} />
            <Text variant="label">Blindado {shieldHours} h más</Text>
          </View>
        ) : (
          <View />
        )}
        <View style={styles.tools}>
          <IconButton
            floating
            icon={LocateFixed}
            accessibilityLabel="Ver dónde estoy"
            onPress={() => void locate()}
          />
          <IconButton
            floating
            icon={Globe}
            accessibilityLabel="Ver el mundo entero"
            onPress={() => go({ ...worldView, lng: home?.lng ?? worldView.lng })}
          />
        </View>
      </View>
      <View
        style={[styles.bottom, island && { bottom: space.xxxl + ISLAND_SPACE }]}
        pointerEvents="box-none"
      >
        {error ? (
          <Card>
            <Retry
              message={errorMessage(error)}
              loading={isFetching}
              onPress={() => void refetch()}
            />
          </Card>
        ) : area && owner ? (
          <Touch
            sink="row"
            accessibilityRole="button"
            accessibilityHint="Abre su perfil"
            onPress={() => router.push(`/perfil/${owner.id}`)}
          >
            <Card style={styles.owner}>
              <Avatar name={owner.displayName} uri={owner.avatarUrl} />
              <View style={styles.flex}>
                <Text variant="cardTitle" numberOfLines={1}>
                  {owner.id === myId ? 'Tu territorio' : owner.displayName}
                </Text>
                <Text variant="bodySm" tone="secondary" numberOfLines={2}>
                  {formatNumber(area.heat)}° ·{' '}
                  {owner.id === myId
                    ? 'Vuelve a rodearlo para que no se enfríe'
                    : (owner.gymName ?? 'Rodéalo corriendo para robárselo')}
                </Text>
              </View>
              <Text variant="stat" tone="fire">
                {formatArea(area.areaM2)}
              </Text>
            </Card>
          </Touch>
        ) : (
          <InView {...inView} loading={isFetching} onPress={() => setListing(true)} />
        )}
        {children}
      </View>
      <BottomSheet visible={listing} onClose={() => setListing(false)} title="Quiénes mandan aquí">
        <ScrollView style={styles.leaders} showsVerticalScrollIndicator={false}>
          {inView.leaders.map(({ owner: leader, areaM2 }, index) => (
            <RankingRow
              key={leader.id}
              rank={index + 1}
              name={leader.displayName}
              uri={leader.avatarUrl}
              subtitle={leader.gymName}
              value={formatArea(areaM2)}
              delta={null}
              mine={leader.id === myId}
              share={areaM2 / (inView.leaders[0]?.areaM2 ?? 1)}
              onPress={() => {
                setListing(false);
                router.push(`/perfil/${leader.id}`);
              }}
            />
          ))}
        </ScrollView>
      </BottomSheet>
    </View>
  );
}

type Owner = TerritoryMapData['owners'][number];
type Ranking = {
  areaM2: number;
  people: number;
  leaders: { owner: Owner; areaM2: number }[];
};

/** Quiénes tienen más en la parte del mapa que se ve. */
function ranking(data: TerritoryMapData | TerritoryWorld | undefined, far: boolean): Ranking {
  if (!data) return { areaM2: 0, people: 0, leaders: [] };
  const owners = new Map(data.owners.map((owner) => [owner.id, owner]));
  const named = (items: Iterable<readonly [string, number]>) =>
    [...items].flatMap(([id, areaM2]) => {
      const owner = owners.get(id);
      return owner ? [{ owner, areaM2 }] : [];
    });
  if ('leaders' in data) {
    if (!far) return { areaM2: 0, people: 0, leaders: [] };
    const { areaM2, people, leaders } = data;
    return { areaM2, people, leaders: named(leaders.map((item) => [item.ownerId, item.areaM2])) };
  }
  const totals = new Map<string, number>();
  for (const { ownerId, areaM2 } of data.territories) {
    totals.set(ownerId, (totals.get(ownerId) ?? 0) + areaM2);
  }
  const leaders = named(totals).sort((a, b) => b.areaM2 - a.areaM2);
  return {
    areaM2: leaders.reduce((total, item) => total + item.areaM2, 0),
    people: leaders.length,
    leaders,
  };
}

type InViewProps = Ranking & { loading: boolean; onPress: () => void };

/** Lo que hay en pantalla: cuánto, entre cuántos, y la puerta a la lista. */
function InView({ areaM2, people, loading, onPress }: InViewProps) {
  const styles = useStyles();
  if (people === 0) {
    return (
      <View style={styles.legend}>
        <Text variant="label">
          {loading ? 'Buscando territorios…' : 'Nadie conquistó aquí todavía'}
        </Text>
      </View>
    );
  }
  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      accessibilityLabel={`${formatArea(areaM2)} conquistados por ${plural(people, 'persona', 'personas')}. Ver quiénes`}
      onPress={onPress}
    >
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        colors={['#083E3B', '#098369']}
        style={styles.report}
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
            {plural(people, 'persona', 'personas')}
          </Text>
          <Text variant="title" style={styles.white}>
            {formatArea(areaM2)}{' '}
            <Text variant="label" style={styles.white}>
              conquistados
            </Text>
          </Text>
        </View>
        <Image resizeMode="contain" style={{ width: 74, height: 80 }} source={art_map} />
        <ChevronRight color="#FFF" size={iconSize.row} />
      </LinearGradient>
    </Touch>
  );
}

type IntroProps = { object: EmblemName; title: string; children: string };

/** Qué se compite en esta tabla, con su trofeo. */
function Intro({ object, title, children }: IntroProps) {
  const styles = useStyles();
  return (
    <View style={styles.intro}>
      <View style={styles.introText}>
        <Text variant="name" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="bodySm" tone="secondary">
          {children}
        </Text>
      </View>
      <Emblem bare name={object} size={TROPHY} />
    </View>
  );
}

// ─── Liga ───────────────────────────────────────────────────────────────────────

function League() {
  const styles = useStyles();
  const { data, error, isFetching, refetch } = useRunLeague();
  const myId = useSession((s) => s.user?.id);
  if (!data) return <Waiting error={error} loading={isFetching} retry={refetch} />;

  const { name, detail } = leagueLabels[data.league];
  return (
    <ScrollView
      style={styles.scroll}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.list}
    >
      <Intro object="medal" title={`Liga ${name}`}>
        {`${detail}. Compites con gente de tu nivel, de lunes a domingo.`}
      </Intro>
      {data.rows.length === 0 ? (
        <EmptyState
          title="Nadie corrió todavía esta semana"
          message="La primera carrera se queda con el puesto 1."
        />
      ) : (
        <>
          <Podium
            top={data.rows.slice(0, PODIUM).map(({ rank, user, distanceM }) => ({
              rank,
              name: user.displayName,
              uri: user.avatarUrl,
              value: formatKm(distanceM),
              onPress: () => router.push(`/perfil/${user.id}`),
            }))}
          />
          {data.rows
            .slice(PODIUM)
            .map(({ rank, user, distanceM }: RunLeagueBoard['rows'][number]) => (
              <RankingRow
                key={user.id}
                rank={rank}
                name={user.displayName}
                uri={user.avatarUrl}
                subtitle={`@${user.username}`}
                value={formatKm(distanceM)}
                delta={null}
                mine={user.id === myId}
                share={distanceM / Math.max(1, data.rows[0]?.distanceM ?? 1)}
                onPress={() => router.push(`/perfil/${user.id}`)}
              />
            ))}
        </>
      )}
    </ScrollView>
  );
}

// ─── Guerra de gyms ─────────────────────────────────────────────────────────────

function Gyms() {
  const styles = useStyles();
  const { data, error, isFetching, refetch } = useGymWar();
  if (!data) return <Waiting error={error} loading={isFetching} retry={refetch} />;
  if (!data.city) {
    return (
      <EmptyState
        title="Elige tu gym para sumar a su equipo"
        message="Cada territorio que conquistas suma para tu gym en la guerra de tu ciudad. Sin gym también juegas."
        action={{ label: 'Elegir mi gym', onPress: () => router.push('/ajustes/gym') }}
      />
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.list}
    >
      <Intro object="shield" title={`Guerra de ${data.city}`}>
        Gana el gym con más terreno por corredor, así uno chico le puede ganar a uno grande. Hacen
        falta 3 corredores en la semana para competir.
      </Intro>
      {data.gyms.length === 0 ? (
        <EmptyState title="Ningún gym tiene territorio todavía" />
      ) : (
        data.gyms.map((gym, index) => (
          <GymRow
            key={gym.gymId}
            gym={gym}
            order={index}
            share={gym.areaPerRunnerM2 / Math.max(1, ...data.gyms.map((g) => g.areaPerRunnerM2))}
          />
        ))
      )}
    </ScrollView>
  );
}

type GymRowProps = { gym: GymWar['gyms'][number]; share: number; order: number };

function GymRow({ gym, share, order }: GymRowProps) {
  const styles = useStyles();
  return (
    <View style={[styles.gym, gym.isMine && styles.mine]}>
      <Text variant="value" tone={gym.isMine ? 'primary' : 'tertiary'} style={styles.rank}>
        {gym.rank ?? '–'}
      </Text>
      <View style={styles.flex}>
        <Text variant="cardTitle" numberOfLines={1}>
          {gym.name}
        </Text>
        <Text variant="bodySm" tone="secondary">
          {formatArea(gym.areaM2)} · {plural(gym.runners, 'corredor', 'corredores')}
        </Text>
        <View style={styles.bar}>
          <Bar share={share} order={order} cold={!gym.isMine} />
        </View>
      </View>
      <View style={styles.average}>
        <Text variant="value">{formatArea(gym.areaPerRunnerM2)}</Text>
        <Text variant="bodySm" tone="secondary">
          por corredor
        </Text>
      </View>
    </View>
  );
}

type WaitingProps = { error: Error | null; loading: boolean; retry: () => unknown };

function Waiting({ error, loading, retry }: WaitingProps) {
  if (error) {
    return <Retry message={errorMessage(error)} loading={loading} onPress={() => void retry()} />;
  }
  return <RowsSkeleton />;
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  map: { position: 'absolute', top: 0, left: 0, right: 0 },
  city: { flex: 1, borderRadius: 0 },
  white: { color: '#FFF' },
  metric: { flexDirection: 'row', gap: space.xs, alignItems: 'center' },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  report: {
    overflow: 'hidden',
    flexDirection: 'row',
    borderRadius: radius.control,
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  header: { gap: space.sm, paddingHorizontal: space.xl, paddingBottom: space.md },
  headerFade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  // La fila propia sobresale del margen: la lista le deja lugar.
  scroll: { marginHorizontal: -space.sm },
  list: { paddingHorizontal: space.sm, paddingBottom: space.md },
  intro: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingBottom: space.lg },
  introText: { flex: 1, gap: space.sm },
  top: {
    position: 'absolute',
    left: space.xl,
    right: space.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tools: { gap: space.md },
  // Deja libre el crédito del mapa, que va abajo a la derecha.
  bottom: {
    position: 'absolute',
    bottom: space.xxxl,
    left: space.xl,
    right: space.xl,
    gap: space.md,
  },
  legend: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.sm,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  leaders: { maxHeight: 420 },
  owner: { flexDirection: 'row', alignItems: 'center' },
  gym: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginHorizontal: -space.sm,
    paddingHorizontal: space.sm,
    borderRadius: radius.control,
  },
  bar: { paddingTop: space.sm },
  mine: { backgroundColor: colors.control },
  rank: { minWidth: 24 },
  average: { alignItems: 'flex-end' },
}));
