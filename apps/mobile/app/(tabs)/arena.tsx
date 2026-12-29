import {
  formatNumber,
  isInTerritory,
  type Coordinates,
  type GymWar,
  type RunLeagueBoard,
  type TerritoryMap as TerritoryMapData,
} from '@forge/shared';
import { router, useIsFocused } from 'expo-router';
import { Dumbbell, Footprints, History, LocateFixed, Shield, Trophy } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useNow } from '@/lib/clock';
import { plural } from '@/lib/labels';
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
  type MapBox,
} from '@/lib/territory';
import { useUserProfile } from '@/lib/users';
import { Avatar } from '@/ui/avatar';
import { IconButton } from '@/ui/buttons';
import { Card } from '@/ui/card';
import { EmptyState, Retry, Skeleton, Toast } from '@/ui/feedback';
import { Pill } from '@/ui/pill';
import { PrimaryButton } from '@/ui/primary-button';
import { RankingRow } from '@/ui/ranking';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { TerritoryMap, type MapArea } from '@/ui/territory-map';
import { Text } from '@/ui/text';
import { space, territoryColors } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

type Tab = 'map' | 'league' | 'gyms';

const tabs: readonly { value: Tab; label: string }[] = [
  { value: 'map', label: 'Mapa' },
  { value: 'league', label: 'Liga' },
  { value: 'gyms', label: 'Gyms' },
];

/** Donde abre el mapa de quien no tiene gym ni dio la ubicación: Buenos Aires. */
const defaultCenter: Coordinates = { lat: -34.6037, lng: -58.3816 };
/** Con más caras, el mapa se tapa: solo los territorios más grandes. */
const MAX_FACES = 15;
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
  const styles = useStyles();
  const [tab, setTab] = useState<Tab>('map');
  const { data: mine } = useMyTerritory();
  const isRunning = useRun((s) => s.active !== null);

  return (
    <Screen>
      <ScreenHeader
        title="Territorio"
        subtitle={
          mine
            ? `${formatArea(mine.areaM2)} tuyos · ${formatKm(mine.weekDistanceM)} esta semana`
            : 'Corre y haz tuya la ciudad'
        }
        right={
          <IconButton
            icon={History}
            accessibilityLabel="Mis carreras"
            onPress={() => router.push('/carreras')}
          />
        }
      />
      <SegmentedControl options={tabs} value={tab} onChange={setTab} />
      <View style={styles.body}>
        {tab === 'map' ? <CityMap /> : null}
        {tab === 'league' ? <League /> : null}
        {tab === 'gyms' ? <Gyms /> : null}
      </View>
      <PrimaryButton
        icon={Footprints}
        label={isRunning ? 'Volver a la carrera' : 'Salir a correr'}
        onPress={() => router.push('/correr')}
      />
    </Screen>
  );
}

// ─── Mapa ───────────────────────────────────────────────────────────────────────

function CityMap() {
  const { colors } = useTheme();
  const styles = useStyles();
  const isFocused = useIsFocused();
  const myId = useSession((s) => s.user?.id);
  const { data: profile } = useUserProfile(myId);
  const { data: mine } = useMyTerritory();
  const [here, setHere] = useState<Coordinates | null>(null);
  const [box, setBox] = useState<MapBox | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  const { data, error, isFetching, refetch } = useTerritoryMap(box);
  const now = useNow(60_000);

  // Sin pedir el permiso: eso pasa al tocar "Ver dónde estoy" o al correr.
  useEffect(() => {
    let current = true;
    void currentLocation({ ask: false }).then((location) => {
      if (current && location) setHere(location);
    });
    return () => {
      current = false;
    };
  }, []);

  const locate = async () => {
    const location = await currentLocation({ ask: true });
    if (location) setHere(location);
    else setNotice('No pudimos encontrarte. Revisa el permiso de ubicación.');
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

  const area = data?.territories.find((item) => areaKey(item) === selected);
  const owner = data?.owners.find(({ id }) => id === area?.ownerId);
  const center =
    here ?? (profile?.gym ? { lat: profile.gym.lat, lng: profile.gym.lng } : defaultCenter);
  const shieldHours = mine?.shieldedUntil
    ? Math.ceil((Date.parse(mine.shieldedUntil) - now) / 3_600_000)
    : 0;

  return (
    <View style={styles.flex}>
      <Toast message={notice ?? ''} tone="error" visible={notice !== null} onHide={hideNotice} />
      {/* Espera al perfil para abrir en su gym y no saltar de una ciudad a otra. */}
      {profile && isFocused ? (
        <TerritoryMap
          style={styles.flex}
          center={center}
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
      <View style={styles.top} pointerEvents="box-none">
        {shieldHours > 0 ? (
          <Pill icon={Shield} tone="info" label={`Blindado ${shieldHours} h más`} />
        ) : (
          <View />
        )}
        <IconButton
          icon={LocateFixed}
          accessibilityLabel="Ver dónde estoy"
          onPress={() => void locate()}
        />
      </View>
      <View style={styles.bottom} pointerEvents="box-none">
        {error ? (
          <Card>
            <Retry
              message={errorMessage(error)}
              loading={isFetching}
              onPress={() => void refetch()}
            />
          </Card>
        ) : area && owner ? (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Abre su perfil"
            onPress={() => router.push(`/perfil/${owner.id}`)}
          >
            <Card style={styles.owner}>
              <Avatar name={owner.displayName} uri={owner.avatarUrl} size={36} />
              <View style={styles.flex}>
                <Text variant="rowTitle" numberOfLines={1}>
                  {owner.id === myId ? 'Tu territorio' : owner.displayName}
                </Text>
                <Text variant="caption" tone="secondary" numberOfLines={1}>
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
          </Pressable>
        ) : (
          <View style={styles.legend}>
            {box && isTooFar(box) ? (
              <Text variant="caption">Acerca el mapa para ver los territorios</Text>
            ) : (
              <>
                <Key color={colors.fire} label="Tuyo" />
                <Text variant="caption">Cada color es una persona</Text>
              </>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

function Key({ color, label }: { color: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.key}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="caption">{label}</Text>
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
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
      <Card hot>
        <Text variant="name">Liga {name}</Text>
        <Text variant="bodySm" tone="onHot">
          {detail}. Compites con gente de tu nivel, de lunes a domingo.
        </Text>
      </Card>
      {data.rows.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="Nadie corrió todavía esta semana"
          message="La primera carrera se queda con el puesto 1."
        />
      ) : (
        data.rows.map(({ rank, user, distanceM }: RunLeagueBoard['rows'][number]) => (
          <RankingRow
            key={user.id}
            rank={rank}
            name={user.displayName}
            uri={user.avatarUrl}
            subtitle={`@${user.username}`}
            value={formatKm(distanceM)}
            delta={null}
            mine={user.id === myId}
            onPress={() => router.push(`/perfil/${user.id}`)}
          />
        ))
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
        icon={Dumbbell}
        title="Elige tu gym para sumar a su equipo"
        message="Cada territorio que conquistas suma para tu gym en la guerra de tu ciudad. Sin gym también juegas."
        action={{ label: 'Elegir mi gym', onPress: () => router.push('/ajustes/gym') }}
      />
    );
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
      <Card hot>
        <Text variant="name">Guerra de {data.city}</Text>
        <Text variant="bodySm" tone="onHot">
          Gana el gym con más terreno por corredor, así uno chico le puede ganar a uno grande. Hacen
          falta 3 corredores en la semana para competir.
        </Text>
      </Card>
      {data.gyms.length === 0 ? (
        <EmptyState icon={Dumbbell} title="Ningún gym tiene territorio todavía" />
      ) : (
        data.gyms.map((gym) => <GymRow key={gym.gymId} gym={gym} />)
      )}
    </ScrollView>
  );
}

function GymRow({ gym }: { gym: GymWar['gyms'][number] }) {
  const styles = useStyles();
  return (
    <Card hot={gym.isMine} style={styles.owner}>
      <Text variant="number" tone={gym.isMine ? 'amber' : 'secondary'} style={styles.rank}>
        {gym.rank ?? '–'}
      </Text>
      <View style={styles.flex}>
        <Text variant="rowTitle" numberOfLines={1}>
          {gym.name}
        </Text>
        <Text variant="caption" tone={gym.isMine ? 'onHot' : 'secondary'}>
          {formatArea(gym.areaM2)} · {plural(gym.runners, 'corredor', 'corredores')}
        </Text>
      </View>
      <View style={styles.average}>
        <Text variant="value">{formatArea(gym.areaPerRunnerM2)}</Text>
        <Text variant="caption" tone={gym.isMine ? 'onHot' : 'secondary'}>
          por corredor
        </Text>
      </View>
    </Card>
  );
}

type WaitingProps = { error: Error | null; loading: boolean; retry: () => unknown };

function Waiting({ error, loading, retry }: WaitingProps) {
  if (error) {
    return <Retry message={errorMessage(error)} loading={loading} onPress={() => void retry()} />;
  }
  return <Skeleton height={96} />;
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  body: { flex: 1 },
  list: { gap: space.md, paddingBottom: space.md },
  top: {
    position: 'absolute',
    top: space.md,
    left: space.md,
    right: space.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  // Deja libre el crédito del mapa, que va abajo a la derecha.
  bottom: { position: 'absolute', bottom: space.xxxl, left: space.md, right: space.md },
  legend: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: space.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: 999,
    backgroundColor: colors.surface,
  },
  key: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  dot: { width: 10, height: 10, borderRadius: 5 },
  owner: { flexDirection: 'row', alignItems: 'center' },
  rank: { minWidth: 24, textAlign: 'center' },
  average: { alignItems: 'flex-end' },
}));
