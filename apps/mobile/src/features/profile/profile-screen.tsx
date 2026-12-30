import { formatNumber, weeklyVolumes, type UserProfile, type UserStats } from '@forge/shared';
import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { useNow } from '@/lib/clock';
import { levelLabel } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { routineSubtitle } from '@/lib/routines';
import { useSession } from '@/lib/session';
import { useStartRoutine } from '@/lib/start-workout';
import {
  personDetail,
  useUserProfile,
  useUserRoutines,
  useUserStats,
  useUserWorkouts,
  useWeekMuscles,
  workoutLabels,
  yearLabel,
} from '@/lib/users';
import { BackLink } from '@/ui/back-link';
import { IconButton, TextLink } from '@/ui/buttons';
import { EmptyState, Retry, Skeleton, Toast } from '@/ui/feedback';
import { YearHeatmap } from '@/ui/heatmaps';
import { MusclePlate } from '@/ui/muscle-plate';
import { Plate } from '@/ui/plate';
import {
  ProfileCounters,
  ProfileHeader,
  RecordsWall,
  SectionHeader,
  WorkoutRow,
} from '@/ui/profile';
import { RoutineRow } from '@/ui/routine';
import { Rows } from '@/ui/rows';
import { Scene, SceneSheet, SceneStatusBar, useSceneHeight } from '@/ui/scene';
import { Screen } from '@/ui/screen';
import { StatTiles } from '@/ui/stats';
import { Text } from '@/ui/text';
import { size, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { VolumeChart } from '@/ui/volume-chart';

import { Follow } from './follow';

/**
 * Perfil propio o ajeno (T-16, pantalla 08): quién es, su constancia, sus récords, lo que publica y
 * lo que entrena. El propio lleva a Ajustes; el ajeno, a seguir.
 */
export function ProfileScreen({ userId }: { userId: string | undefined }) {
  const styles = useStyles();
  const myId = useSession((s) => s.user?.id);
  const reloadUser = useSession((s) => s.reloadUser);
  const { data: profile, error, isFetching, refetch } = useUserProfile(userId);
  const stats = useUserStats(userId);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  const isMe = userId === myId;
  const scrollY = useSharedValue(0);
  const [cheers, setCheers] = useState(0);
  const sceneHeight = Math.min(useSceneHeight(), 336);

  // La app abrió sin señal: todavía no se sabe de quién es la sesión.
  const offline = !userId;

  return (
    <View style={styles.root}>
      <Screen
        withTabBar={false}
        scroll
        scrollY={scrollY}
        scene={
          <Scene
            height={sceneHeight}
            scrollY={scrollY}
            cheer={cheers}
            heat={stats.data?.heat}
            mood={stats.data?.heat === 'cold' ? 'asleep' : 'happy'}
            progress={stats.data && CLIMB[stats.data.level]}
          />
        }
        style={styles.screen}
      >
        <SceneStatusBar />
        <SceneSheet
          scene={sceneHeight}

          onPoke={() => setCheers((count) => count + 1)}
          over={
            <BackLink
              right={
                isMe ? (
                  <IconButton
                    icon={Settings}
                    accessibilityLabel="Ajustes"
                    onPress={() => router.push('/ajustes')}
                  />
                ) : profile ? (
                  <Follow
                    userId={profile.id}
                    name={profile.displayName}
                    following={profile.isFollowing}
                    onError={setNotice}
                  />
                ) : null
              }
            />
          }
        >
          {profile ? (
            <>
              <Identity profile={profile} stats={stats.data} statsFailed={stats.isError} />
              {stats.data ? (
                <Progress stats={stats.data} isMe={isMe} />
              ) : stats.error ? (
                <Retry
                  message="No pudimos cargar el calendario y los récords."
                  loading={stats.isFetching}
                  onPress={() => void stats.refetch()}
                />
              ) : (
                <ProgressSkeleton />
              )}
              <PublishedRoutines userId={profile.id} isMe={isMe} />
              <LatestWorkouts userId={profile.id} isMe={isMe} />
            </>
          ) : error || offline ? (
            <EmptyState
              broken
              title="No pudimos cargar el perfil"
              message={error ? errorMessage(error) : 'Revisa tu conexión y prueba de nuevo.'}
              action={{
                label: isFetching ? 'Cargando…' : 'Reintentar',
                onPress: () =>
                  void (offline ? reloadUser() : Promise.all([refetch(), stats.refetch()])),
              }}
            />
          ) : (
            <>
              <IdentitySkeleton />
              <ProgressSkeleton />
            </>
          )}
        </SceneSheet>
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

/** Hasta dónde subió su brasa en el cerro: cada metal, un tramo. */
const CLIMB = { iron: 0.2, steel: 0.45, titanium: 0.72, obsidian: 1 } as const;

/** Avatar, nombre, nivel, bio y contadores. */
function Identity({
  profile,
  stats,
  statsFailed,
}: {
  profile: UserProfile;
  stats: UserStats | undefined;
  statsFailed: boolean;
}) {
  const { id, displayName, username, avatarUrl, bio, gym } = profile;
  const { workoutsCount, followersCount, followingCount } = profile;
  return (
    <>
      <ProfileHeader
        name={displayName}
        uri={avatarUrl}
        detail={personDetail(username, gym?.name)}
        streakDays={stats?.streakDays}
        heat={stats?.heat}
        level={stats ? levelLabel(stats.level, stats.heat) : statsFailed ? null : undefined}
      />
      {bio ? <Text>{bio}</Text> : null}
      <ProfileCounters
        counters={[
          { value: workoutsCount, label: workoutsCount === 1 ? 'entreno' : 'entrenos' },
          {
            value: followersCount,
            label: followersCount === 1 ? 'seguidor' : 'seguidores',
            onPress: () => router.push(`/perfil/${id}/seguidores`),
          },
          {
            value: followingCount,
            label: 'siguiendo',
            onPress: () => router.push(`/perfil/${id}/siguiendo`),
          },
        ]}
      />
    </>
  );
}

const WEEKS = 8;

/** Calendario del año, muro de récords, kilos por semana y músculos. */
function Progress({ stats, isMe }: { stats: UserStats; isMe: boolean }) {
  const muscles = useWeekMuscles(stats.userId);
  const weeks = weeklyVolumes(stats.calendar, stats.today, WEEKS);
  return (
    <>
      <Plate>
        <YearHeatmap title={yearLabel(stats)} calendar={stats.calendar} today={stats.today} />
        <StatTiles
          tiles={[
            {
              value: formatNumber(Math.round(stats.totals.volumeKg)),
              label: 'kg movidos',
              highlight: true,
            },
            {
              value: formatNumber(stats.totals.trainingDays),
              label: stats.totals.trainingDays === 1 ? 'día entrenado' : 'días entrenados',
            },
          ]}
        />
      </Plate>
      <RecordsWall
        records={stats.recordsWall}
        hint={
          isMe && stats.recordsWall.totalKg === null
            ? 'Con tu mejor marca en los tres ves tu total.'
            : undefined
        }
      />
      {weeks.some(({ volumeKg }) => volumeKg > 0) ? <VolumeChart weeks={weeks} /> : null}
      {muscles ? <MusclePlate title="Últimos 7 días" week={muscles} /> : null}
    </>
  );
}

function PublishedRoutines({ userId, isMe }: { userId: string; isMe: boolean }) {
  const styles = useStyles();
  const { data, error, isFetching, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useUserRoutines(userId);
  const { starting, start } = useStartRoutine();
  const routines = data?.pages.flatMap((page) => page.items) ?? [];

  // En un perfil ajeno, una sección vacía no dice nada.
  if (!isMe && data && routines.length === 0) return null;
  return (
    <View style={styles.section}>
      <SectionHeader
        title="Rutinas publicadas"
        right={
          isMe ? (
            <TextLink label="Mis rutinas" onPress={() => router.push('/rutinas')} />
          ) : undefined
        }
      />
      <Rows>
        {routines.map((routine) => (
          <RoutineRow
            key={routine.id}
            title={routine.title}
            subtitle={routineSubtitle(routine, true)}
            starting={starting === routine.id}
            onPress={() => router.push(`/rutinas/${routine.id}`)}
            onStart={() => start(routine.id)}
          />
        ))}
      </Rows>
      {data ? (
        routines.length === 0 ? (
          <Text variant="bodySm" tone="secondary">
            Publica una rutina para que cualquiera la pueda ver y guardar.
          </Text>
        ) : null
      ) : error ? (
        <Retry
          message="No pudimos cargar las rutinas."
          loading={isFetching}
          onPress={() => void refetch()}
        />
      ) : (
        <Skeleton height={78} />
      )}
      {hasNextPage ? (
        <More loading={isFetchingNextPage} onPress={() => void fetchNextPage()} />
      ) : null}
    </View>
  );
}

function LatestWorkouts({ userId, isMe }: { userId: string; isMe: boolean }) {
  const styles = useStyles();
  // "Hoy" y "Ayer" cambian a medianoche: alcanza con revisarlo cada minuto.
  const now = new Date(useNow(60_000));
  const { data, error, isFetching, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useUserWorkouts(userId);
  const workouts = data?.pages.flatMap((page) => page.items) ?? [];
  const heaviest = Math.max(1, ...workouts.map(({ volumeKg }) => volumeKg));

  return (
    <View style={styles.section}>
      <SectionHeader title="Últimos entrenos" />
      <Rows>
        {workouts.map((workout, index) => (
          <WorkoutRow
            key={workout.id}
            title={workout.title}
            verified={workout.verified}
            share={workout.volumeKg / heaviest}
            order={index}
            {...workoutLabels(workout, now)}
          />
        ))}
      </Rows>
      {data ? (
        workouts.length === 0 ? (
          <Text variant="bodySm" tone="secondary">
            {isMe ? 'Tu primer entreno aparece aquí.' : 'Todavía no tiene entrenos.'}
          </Text>
        ) : null
      ) : error ? (
        <Retry
          message="No pudimos cargar los entrenos."
          loading={isFetching}
          onPress={() => void refetch()}
        />
      ) : (
        <Skeleton height={78} />
      )}
      {hasNextPage ? (
        <More loading={isFetchingNextPage} onPress={() => void fetchNextPage()} />
      ) : null}
    </View>
  );
}

function More({ loading, onPress }: { loading: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <View style={styles.more}>
      <TextLink label={loading ? 'Cargando…' : 'Ver más'} disabled={loading} onPress={onPress} />
    </View>
  );
}

function IdentitySkeleton() {
  const styles = useStyles();
  return (
    <>
      <View style={styles.identity}>
        <Skeleton width={size.avatarProfile} height={size.avatarProfile} round />
        <View style={styles.identityText}>
          <Skeleton width="70%" height={34} />
          <Skeleton width="80%" height={14} />
          <Skeleton width={122} height={26} round />
        </View>
      </View>
      <Skeleton height={38} />
    </>
  );
}

function ProgressSkeleton() {
  return (
    <>
      <Skeleton height={181} />
      <Skeleton height={114} />
    </>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  screen: { gap: 0, paddingTop: 0 },
  // El ícono llega al margen; su zona de toque lo pasa.
  section: { gap: space.sm, paddingTop: space.lg },
  more: { alignItems: 'flex-start' },
  identity: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: space.lg },
  identityText: { flex: 1, gap: space.sm },
}));
