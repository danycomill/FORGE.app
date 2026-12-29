import { formatDay, formatNumber, levelProgress, type Forge } from '@forge/shared';
import { router } from 'expo-router';
import { Bell, ChevronRight, CloudUpload, MapPin, WifiOff, Zap } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { useNow, useSecondsSince } from '@/lib/clock';
import {
  friendsDetail,
  lastSetLabel,
  startedLabel,
  temperatureLabel,
  toDayCell,
  useForge,
  useFriendsTraining,
} from '@/lib/forge';
import { useGymHere } from '@/lib/gyms';
import { formatClock } from '@/lib/labels';
import { useHasUnread } from '@/lib/notifications';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { startWorkout } from '@/lib/start-workout';
import { useUserProfile } from '@/lib/users';
import { useWorkout } from '@/lib/workout';
import { Avatar } from '@/ui/avatar';
import { IconButton, LightButton } from '@/ui/buttons';
import { BottomSheet, EmptyState, Skeleton } from '@/ui/feedback';
import { FriendRow, FriendsLine } from '@/ui/friends';
import { WeekStrip } from '@/ui/heatmaps';
import { Piece } from '@/ui/piece';
import { PieceStage } from '@/ui/piece-stage';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { iconSize, radius, size, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

/** Si la app se cerró con un entreno a medias, al abrirla se vuelve a él una sola vez (T-11). */
let resumedOnLaunch = false;

/** Forja (Home, pantalla 01): tu pieza, tu racha, la semana y el botón para entrenar (T-15). */
export default function ForjaScreen() {
  const styles = useStyles();
  const active = useWorkout((s) => (s.outbox.finish || s.outbox.discard ? null : s.active));
  const user = useSession((s) => s.user);
  const forge = useForge();
  const hasUnread = useHasUnread();
  const now = useNow(60_000);

  useEffect(() => {
    // navigate y no push: si la abrió el aviso del descanso, los dos piden la misma pantalla.
    if (active && !resumedOnLaunch) router.navigate('/entreno');
    resumedOnLaunch = true;
    // Solo al montar: después, minimizar el entreno tiene que dejarte en Forja.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen scroll style={styles.screen}>
      <View style={styles.top}>
        <Text variant="label" tone="secondary" style={styles.date}>
          {formatDay(new Date(now))}
        </Text>
        <IconButton
          icon={Bell}
          accessibilityLabel={hasUnread ? 'Notificaciones, hay nuevas' : 'Notificaciones'}
          badge={hasUnread}
          onPress={() => router.push('/notificaciones')}
        />
        <Avatar
          name={user?.displayName ?? 'Tú'}
          uri={user?.avatarUrl}
          size={size.avatar - space.sm}
          accessibilityLabel="Abrir tu perfil"
          onPress={() => router.push('/perfil')}
        />
      </View>

      {forge.data ? (
        <Streak forge={forge.data} />
      ) : forge.error ? (
        <View style={styles.block}>
          <EmptyState
            icon={WifiOff}
            title="No pudimos cargar tu racha"
            message={errorMessage(forge.error)}
          />
          <LightButton
            label={forge.isFetching ? 'Cargando…' : 'Reintentar'}
            disabled={forge.isFetching}
            onPress={() => void forge.refetch()}
          />
        </View>
      ) : (
        <StreakSkeleton />
      )}

      <View style={styles.start}>
        {active ? (
          <ActiveWorkout startedAt={active.startedAt} title={active.title} />
        ) : (
          <PrimaryButton
            heat
            label="Empezar entreno"
            icon={Zap}
            iconFill
            onPress={() => startWorkout()}
          />
        )}
        <SavingWorkout />
        <GymLine userId={user?.id} />
      </View>

      {forge.data ? <Week forge={forge.data} /> : null}
      <FriendsTraining now={now} />
    </Screen>
  );
}

/** La pieza, que se sale por la derecha, y sobre su borde la racha: lo primero que se lee. */
function Streak({ forge }: { forge: Forge }) {
  const styles = useStyles();
  const { streakDays } = forge;

  return (
    <PieceStage
      piece={(side) => <Piece heat={levelProgress(forge.temperature, forge.level)} size={side} />}
    >
      <View accessible accessibilityRole="header">
        <Text
          variant="hero"
          maxFontSizeMultiplier={1}
          numberOfLines={1}
          style={streakDays > 999 && styles.longStreak}
        >
          {formatNumber(streakDays)}
        </Text>
        <Text variant="name" style={styles.unit}>
          {streakDays === 1 ? 'día seguido' : 'días seguidos'}
        </Text>
      </View>
      <Text tone="secondary">
        {/* Quien nunca tuvo racha no necesita su temperatura: necesita saber cómo se enciende. */}
        {forge.longestStreak === 0
          ? 'Entrena 10 minutos y enciende tu racha'
          : temperatureLabel(forge)}
      </Text>
    </PieceStage>
  );
}

function Week({ forge }: { forge: Forge }) {
  return (
    <WeekStrip
      days={forge.week.map(toDayCell)}
      todayIndex={forge.week.findIndex((day) => day.isToday)}
      goal={{ done: forge.trainedThisWeek, target: forge.weeklyGoal }}
      shields={forge.shields}
    />
  );
}

/** Lo mismo que `Streak`, con el mismo alto, mientras llegan los datos: la pieza, todavía fría. */
function StreakSkeleton() {
  const styles = useStyles();
  return (
    <PieceStage piece={(side) => <Piece heat={0} size={side} />}>
      <View style={styles.loading}>
        <Skeleton width={132} height={84} />
        <Skeleton width="58%" height={20} />
      </View>
    </PieceStage>
  );
}

/** Si estás en un gym, dice que el entreno se va a verificar (T-10). Si no, muestra el tuyo. */
function GymLine({ userId }: { userId: string | undefined }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const profile = useUserProfile(userId).data;
  const here = useGymHere(profile?.gym?.id ?? null).data;
  if (!here && !profile?.gym) return null;
  return (
    <View style={styles.note}>
      <MapPin color={here ? colors.live : colors.textSecondary} size={iconSize.inline} />
      <Text variant="bodySm" tone="secondary" numberOfLines={1} style={styles.shrink}>
        {here ? `Estás en ${here.name} · check-in automático` : `Tu gym: ${profile?.gym?.name}`}
      </Text>
    </View>
  );
}

/** Terminó un entreno y todavía no subió: hasta que suba, la racha no lo cuenta. */
function SavingWorkout() {
  const { colors } = useTheme();
  const styles = useStyles();
  const pending = useWorkout((s) => s.outbox.finish !== null);
  if (!pending) return null;
  return (
    <View style={styles.note}>
      <CloudUpload color={colors.textSecondary} size={iconSize.inline} />
      <Text variant="bodySm" tone="secondary" style={styles.shrink}>
        Tu entreno está guardado y se sube solo
      </Text>
    </View>
  );
}

/** "N amigos entrenando ahora" y la lista que abre. Si no entrena nadie, no aparece. */
function FriendsTraining({ now }: { now: number }) {
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const friends = useFriendsTraining().data?.items ?? [];
  if (friends.length === 0) return null;

  const people = friends.map(({ user }) => ({ name: user.displayName, uri: user.avatarUrl }));
  const title = `${friends.length} ${friends.length === 1 ? 'amigo' : 'amigos'} entrenando ahora`;
  return (
    <>
      <FriendsLine
        people={people}
        title={title}
        detail={friendsDetail(friends)}
        onPress={() => setOpen(true)}
      />
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Entrenando ahora">
        <ScrollView style={{ maxHeight: height * 0.6 }} contentContainerStyle={styles.list}>
          {friends.map(({ workoutId, user, startedAt, gymName, lastSet }) => (
            <FriendRow
              key={workoutId}
              name={user.displayName}
              uri={user.avatarUrl}
              detail={[startedLabel(startedAt, now), gymName].filter(Boolean).join(' · ')}
              lastSet={lastSet && lastSetLabel(lastSet)}
              onPress={() => {
                setOpen(false);
                router.push(`/perfil/${user.id}`);
              }}
            />
          ))}
        </ScrollView>
      </BottomSheet>
    </>
  );
}

/** Con un entreno en curso, el botón de empezar es la vuelta a ese entreno. */
function ActiveWorkout({ startedAt, title }: { startedAt: string; title: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const seconds = useSecondsSince(startedAt);
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel="Volver al entreno en curso"
      onPress={() => router.push('/entreno')}
      style={styles.active}
    >
      <View style={styles.activeText}>
        <Text variant="cardTitle" tone="onHeat" numberOfLines={1}>
          {title}
        </Text>
        <Text variant="bodySm" tone="onHeat">
          Entreno en curso
        </Text>
      </View>
      <Text variant="stat" tone="onHeat">
        {formatClock(seconds)}
      </Text>
      <ChevronRight color={colors.onHeat} size={iconSize.button} />
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { gap: space.xxl, paddingTop: space.sm },
  top: { zIndex: 1, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  date: { flex: 1 },
  block: { gap: space.sm },
  // Cuatro cifras con su punto entran a lo ancho.
  longStreak: { fontSize: type.hero.fontSize * 0.72 },
  unit: { marginTop: -space.sm },
  loading: { gap: space.lg },
  start: { gap: space.md, marginTop: -space.xs },
  note: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  shrink: { flexShrink: 1 },
  list: { gap: space.xs },
  active: {
    minHeight: size.cta + space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    paddingLeft: space.xl,
    paddingRight: space.lg,
    borderRadius: radius.surface,
    backgroundColor: colors.heat,
  },
  activeText: { flex: 1 },
}));
