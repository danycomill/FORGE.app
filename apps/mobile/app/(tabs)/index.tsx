import { formatDay, formatNumber, levelProgress, type Forge } from '@forge/shared';
import { router } from 'expo-router';
import { Bell, CloudUpload, Dumbbell, Flame, MapPin, WifiOff, Zap } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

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
import { formatClock, metalLabels } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { startWorkout } from '@/lib/start-workout';
import { useUserProfile } from '@/lib/users';
import { useWorkout } from '@/lib/workout';
import { Avatar } from '@/ui/avatar';
import { IconButton, LightButton } from '@/ui/buttons';
import { BottomSheet, EmptyState, Skeleton } from '@/ui/feedback';
import { FriendRow, FriendsCard } from '@/ui/friends';
import { WeekStrip } from '@/ui/heatmaps';
import { Pill } from '@/ui/pill';
import { PrimaryButton } from '@/ui/primary-button';
import { RingGauge } from '@/ui/ring-gauge';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

/** Si la app se cerró con un entreno a medias, al abrirla se vuelve a él una sola vez (T-11). */
let resumedOnLaunch = false;

/** Forja (Home, pantalla 01): la racha como calor, la semana y el botón para entrenar (T-15). */
export default function ForjaScreen() {
  const styles = useStyles();
  const active = useWorkout((s) => (s.outbox.finish || s.outbox.discard ? null : s.active));
  const user = useSession((s) => s.user);
  const forge = useForge();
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
      <ScreenHeader
        eyebrow={formatDay(new Date(now))}
        title="FORGE"
        titleVariant="logo"
        right={
          <>
            <IconButton
              icon={Bell}
              accessibilityLabel="Notificaciones"
              onPress={() => router.push('/notificaciones')}
            />
            <Avatar
              name={user?.displayName ?? 'Tú'}
              uri={user?.avatarUrl}
              ring={(forge.data?.streakDays ?? 0) > 0}
              accessibilityLabel="Abrir tu perfil"
              onPress={() => router.push('/perfil')}
            />
          </>
        }
      />

      {active ? <ActiveWorkoutCard startedAt={active.startedAt} title={active.title} /> : null}
      <SavingWorkout />

      {forge.data ? (
        <Streak forge={forge.data} />
      ) : forge.error ? (
        <View>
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
        {/* Con un entreno en curso, el botón es la card de arriba. */}
        {active ? null : (
          <PrimaryButton
            label="Empezar entreno"
            icon={Zap}
            iconFill
            onPress={() => startWorkout()}
          />
        )}
        <GymLine userId={user?.id} />
      </View>

      <FriendsTraining now={now} />
    </Screen>
  );
}

/** Anillo con la racha y el avance al nivel siguiente, temperatura y semana. */
function Streak({ forge }: { forge: Forge }) {
  const styles = useStyles();
  const { streakDays, nextLevel } = forge;

  return (
    <>
      <View style={styles.ring}>
        <RingGauge
          progress={levelProgress(forge.temperature, forge.level)}
          eyebrow="Racha"
          value={formatNumber(streakDays)}
          caption={streakDays === 1 ? 'día seguido' : 'días seguidos'}
          fromLabel={metalLabels[forge.level]}
          toLabel={nextLevel ? metalLabels[nextLevel] : undefined}
        />
        <View style={styles.centered}>
          <Pill
            icon={Flame}
            tone="info"
            // Quien nunca tuvo racha no necesita su temperatura: necesita saber cómo se enciende.
            label={
              forge.longestStreak === 0
                ? 'Entrena 10 minutos y enciende tu racha'
                : temperatureLabel(forge)
            }
          />
        </View>
      </View>
      <WeekStrip
        days={forge.week.map(toDayCell)}
        todayIndex={forge.week.findIndex((day) => day.isToday)}
        goal={{ done: forge.trainedThisWeek, target: forge.weeklyGoal }}
        shields={forge.shields}
      />
    </>
  );
}

/** Lo mismo que `Streak`, con el mismo alto, mientras llegan los datos. */
function StreakSkeleton() {
  const styles = useStyles();
  return (
    <>
      <View style={styles.ring}>
        <RingGauge loading eyebrow="Racha" caption="días seguidos" />
        <View style={styles.centered}>
          <Skeleton width="70%" height={32} round />
        </View>
      </View>
      <Skeleton height={136} />
    </>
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
    <View style={styles.gym}>
      <MapPin color={colors.textSecondary} size={size.iconSm} strokeWidth={2} />
      <Text variant="bodySm" tone="secondary" numberOfLines={1} style={styles.shrink}>
        {here ? `Estás en ${here.name} · check-in automático` : `Tu gym: ${profile?.gym?.name}`}
      </Text>
    </View>
  );
}

/** Terminó un entreno y todavía no subió: hasta que suba, la racha no lo cuenta. */
function SavingWorkout() {
  const styles = useStyles();
  const pending = useWorkout((s) => s.outbox.finish !== null);
  if (!pending) return null;
  return (
    <View style={styles.centered}>
      <Pill icon={CloudUpload} tone="info" label="Tu entreno está guardado y se sube solo" />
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
      <FriendsCard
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

function ActiveWorkoutCard({ startedAt, title }: { startedAt: string; title: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const seconds = useSecondsSince(startedAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver al entreno en curso"
      onPress={() => router.push('/entreno')}
      style={({ pressed }) => [styles.active, pressed && styles.pressed]}
    >
      <View style={styles.activeIcon}>
        <Dumbbell color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
      </View>
      <View style={styles.activeText}>
        <Text variant="label" tone="live">
          Entreno en curso · {formatClock(seconds)}
        </Text>
        <Text variant="cardTitle">{title}</Text>
      </View>
      <Text variant="bodySm" tone="fire">
        Volver
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  screen: { gap: space.lg },
  ring: { marginTop: space.sm, gap: space.sm },
  centered: { flexDirection: 'row', justifyContent: 'center' },
  start: { gap: space.sm },
  gym: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs + 2 },
  shrink: { flexShrink: 1 },
  list: { gap: space.xs },
  active: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.fire,
    backgroundColor: colors.hotSurface,
  },
  pressed: { opacity: 0.8 },
  activeIcon: {
    width: size.iconButton,
    height: size.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
    backgroundColor: colors.hotSurfaceStrong,
  },
  activeText: { flex: 1, gap: space.xs },
}));
