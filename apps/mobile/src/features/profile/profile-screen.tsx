import type { UserProfile, UserStats } from '@forge/shared';
import { router } from 'expo-router';
import { Settings, WifiOff } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useNow } from '@/lib/clock';
import { levelLabel } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { fetchRoutine, routineSubtitle } from '@/lib/routines';
import { useSession } from '@/lib/session';
import { startWorkout } from '@/lib/start-workout';
import {
  personDetail,
  useUserProfile,
  useUserRoutines,
  useUserStats,
  useUserWorkouts,
  workoutLabels,
  yearLabel,
} from '@/lib/users';
import { BackLink } from '@/ui/back-link';
import { IconButton } from '@/ui/buttons';
import { EmptyState, Skeleton, Toast } from '@/ui/feedback';
import { YearHeatmap } from '@/ui/heatmaps';
import {
  ProfileCounters,
  ProfileHeader,
  RecordsWall,
  SectionHeader,
  WorkoutRow,
} from '@/ui/profile';
import { RoutineCard } from '@/ui/routine';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { size, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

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

  // La app abrió sin señal: todavía no se sabe de quién es la sesión.
  const offline = !userId;

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} scroll style={styles.screen}>
        <BackLink />
        <ScreenHeader
          title="Perfil"
          titleVariant="titleSm"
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
            icon={WifiOff}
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
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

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
        onFire={(stats?.streakDays ?? 0) > 0}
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

/** Calendario del año y muro de récords. */
function Progress({ stats, isMe }: { stats: UserStats; isMe: boolean }) {
  return (
    <>
      <YearHeatmap title={yearLabel(stats)} calendar={stats.calendar} today={stats.today} />
      <RecordsWall
        records={stats.recordsWall}
        hint={
          isMe && stats.recordsWall.totalKg === null
            ? 'Con tu mejor marca en los tres ves tu total.'
            : undefined
        }
      />
    </>
  );
}

function PublishedRoutines({ userId, isMe }: { userId: string; isMe: boolean }) {
  const styles = useStyles();
  const { data, error, isFetching, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useUserRoutines(userId);
  const [starting, setStarting] = useState<string | null>(null);
  const routines = data?.pages.flatMap((page) => page.items) ?? [];

  // La lista no trae los ejercicios: se piden al empezar.
  const start = async (id: string) => {
    setStarting(id);
    try {
      startWorkout(await fetchRoutine(id));
    } catch (reason) {
      Alert.alert('No pudimos abrir la rutina', errorMessage(reason));
    } finally {
      setStarting(null);
    }
  };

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
      {routines.map((routine) => (
        <RoutineCard
          key={routine.id}
          title={routine.title}
          subtitle={routineSubtitle(routine, true)}
          starting={starting === routine.id}
          onPress={() => router.push(`/rutinas/${routine.id}`)}
          onStart={() => void start(routine.id)}
        />
      ))}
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

  return (
    <View style={styles.section}>
      <SectionHeader title="Últimos entrenos" />
      {workouts.map((workout) => (
        <WorkoutRow
          key={workout.id}
          title={workout.title}
          verified={workout.verified}
          {...workoutLabels(workout, now)}
        />
      ))}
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

function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={12} onPress={onPress}>
      <Text variant="rowTitle" tone="fire">
        {label}
      </Text>
    </Pressable>
  );
}

function More({ loading, onPress }: { loading: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [styles.more, pressed && styles.pressed]}
    >
      <Text variant="rowTitle" tone="secondary">
        {loading ? 'Cargando…' : 'Ver más'}
      </Text>
    </Pressable>
  );
}

/** Falló una parte de la pantalla: el resto sigue a la vista. */
function Retry({
  message,
  loading,
  onPress,
}: {
  message: string;
  loading: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.retry}>
      <Text variant="bodySm" tone="secondary" style={styles.flex}>
        {message}
      </Text>
      <TextLink label={loading ? 'Cargando…' : 'Reintentar'} onPress={onPress} />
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
          <Skeleton width="60%" height={22} />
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
  screen: { gap: space.lg },
  section: { gap: space.md },
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  more: { minHeight: size.iconButton, alignItems: 'center', justifyContent: 'center' },
  retry: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  identityText: { flex: 1, gap: space.sm },
}));
