import Svg, { Circle } from 'react-native-svg';
import {
  formatDay,
  formatNumber,
  levelProgress,
  metalLevelStart,
  trainingPace,
  weeklyVolumes,
  type Forge,
} from '@forge/shared';
import { router } from 'expo-router';
import { Bell, ChevronRight, CloudUpload, MapPin, Zap } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View, Vibration } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { useNow, useSecondsSince } from '@/lib/clock';
import {
  dayMood,
  friendsDetail,
  lastSetLabel,
  startedLabel,
  toDayCell,
  useForge,
  useFriendsTraining,
} from '@/lib/forge';
import { FoodToday } from '@/features/food/food-today';
import { useGymHere } from '@/lib/gyms';
import { formatClock, levelLabel, metalLabels, plural } from '@/lib/labels';
import { useHasUnread } from '@/lib/notifications';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { routineSubtitle, useMyRoutines } from '@/lib/routines';
import { startWorkout, useStartRoutine } from '@/lib/start-workout';
import { useUserProfile, useUserStats, useWeekMuscles } from '@/lib/users';
import { useWorkout } from '@/lib/workout';
import { Avatar } from '@/ui/avatar';
import type { BrasaMood } from '@/ui/brasa';
import { IconButton, LightButton, TextLink } from '@/ui/buttons';
import { BottomSheet, EmptyState, Skeleton } from '@/ui/feedback';
import { FriendRow, FriendsLine } from '@/ui/friends';
import { WeekStrip } from '@/ui/heatmaps';
import { MusclePlate } from '@/ui/muscle-plate';
import { PaceChart } from '@/ui/pace-chart';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { RoutineHero } from '@/ui/routine-hero';
import { Scene, SceneSheet, SceneStatusBar, useSceneHeight, useSceneInk } from '@/ui/scene';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { iconSize, radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';
import { VolumeChart } from '@/ui/volume-chart';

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
  const scrollY = useSharedValue(0);
  const sceneHeight = useSceneHeight();
  const ink = useSceneInk();
  const [cheers, setCheers] = useState(0);
  const poke = () => {
    Vibration.vibrate(14);
    setCheers((count) => count + 1);
  };

  useEffect(() => {
    // navigate y no push: si la abrió el aviso del descanso, los dos piden la misma pantalla.
    if (active && !resumedOnLaunch) router.navigate('/entreno');
    resumedOnLaunch = true;
    // Solo al montar: después, minimizar el entreno tiene que dejarte en Forja.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen
      scroll
      scene={
        <Scene
          height={sceneHeight}
          scrollY={scrollY}
          cheer={cheers}
          {...(forge.data && climb(forge.data))}
          {...(forge.error && !forge.data && { heat: 'cold', mood: 'worried' })}
        />
      }
      scrollY={scrollY}
      style={styles.screen}
    >
      <SceneStatusBar />
      <SceneSheet
        scene={sceneHeight}
        onPoke={poke}
        over={
          <>
            <View style={styles.top}>
              <Text variant="label" style={[styles.date, { color: ink }]}>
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
                size={size.touch}
                accessibilityLabel="Abrir tu perfil"
                onPress={() => router.push('/perfil')}
              />
            </View>
            {forge.data ? <Streak days={forge.data.streakDays} ink={ink} /> : null}
          </>
        }
      >
        {forge.data ? (
          <Mood forge={forge.data} />
        ) : forge.error ? (
          <View style={styles.block}>
            <EmptyState
              plain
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
              onPress={({ nativeEvent: { pageX, pageY } }) =>
                startWorkout(undefined, { from: { x: pageX, y: pageY } })
              }
            />
          )}
          <SavingWorkout />
          <GymLine userId={user?.id} />
        </View>

        {forge.data ? <Week forge={forge.data} /> : null}
        <FoodToday />
        <Routines />
        <FriendsTraining now={now} />
        <Progress userId={user?.id} />
      </SceneSheet>
    </Screen>
  );
}

/** Cómo está tu brasa y cuánto le falta para el próximo metal. */
function climb(forge: Forge) {
  const { temperature, level, heat, nextLevel, daysToNextLevel: days } = forge;
  const trained = forge.week.some(({ isToday, state }) => isToday && state === 'trained');
  const mood: BrasaMood = trained ? 'happy' : heat === 'cold' ? 'asleep' : 'calm';
  const goal = nextLevel
    ? days === null
      ? `${metalLabels[nextLevel]} a ${formatNumber(metalLevelStart[nextLevel])}°`
      : `${metalLabels[nextLevel]} en ${plural(days, 'día', 'días')}`
    : undefined;
  return { heat, mood, goal, progress: levelProgress(temperature, level) };
}

/** La racha, escrita en el cielo. */
function Streak({ days, ink }: { days: number; ink: string }) {
  const styles = useStyles();
  return (
    <View accessible accessibilityRole="header" style={styles.streak}>
      {/* Cuatro cifras con su punto también entran. */}
      <Roll value={formatNumber(days)} variant="hero" color={ink} scale={days > 999 ? 0.62 : 0.9} />
      <Text variant="cardTitle" style={{ color: ink }}>
        {days === 1 ? 'día seguido' : 'días seguidos'}
      </Text>
    </View>
  );
}

/** Lo que te dice la brasa hoy, y su temperatura. */
function Mood({ forge }: { forge: Forge }) {
  const styles = useStyles();
  const { temperature, level, heat, longestStreak } = forge;
  const { title, message } = dayMood(forge);
  const { colors } = useTheme();
  return (
    <View style={styles.summary}>
      <View style={[styles.mood, { flex: 1 }]}>
        <Text variant="title" style={{ fontSize: 26, lineHeight: 32 }}>
          {title}
        </Text>
        <Text tone="secondary">{message}</Text>
      </View>
      {/* Quien nunca tuvo racha no necesita su temperatura: necesita saber cómo se enciende. */}
      {longestStreak === 0 ? null : (
        <View style={styles.gauge}>
          <Svg width={86} height={86} style={{ position: 'absolute' }}>
            <Circle cx={43} cy={43} r={39} stroke={colors.track} strokeWidth={6} fill="none" />
            <Circle
              cx={43}
              cy={43}
              r={39}
              stroke={heat === 'cold' ? colors.ice : colors.heat}
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={[78 * Math.PI, 78 * Math.PI]}
              strokeDashoffset={
                78 * Math.PI * (1 - Math.min(1, Math.max(0, levelProgress(temperature, level))))
              }
              transform="rotate(-90 43 43)"
            />
          </Svg>
          <Text variant="name" tone={heat === 'cold' ? 'ice' : 'fire'}>
            {formatNumber(temperature)}°
          </Text>
          <Text
            variant="caption"
            numberOfLines={2}
            adjustsFontSizeToFit
            style={{ textAlign: 'center' }}
          >
            {levelLabel(level, heat)}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Tus rutinas a mano: se pasan de costado y se empiezan con un toque. Sin ninguna, no aparece. */
function Routines() {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const routines = useMyRoutines().data?.pages[0]?.items.slice(0, ROUTINES) ?? [];
  const { starting, start } = useStartRoutine();
  if (routines.length === 0) return null;
  const alone = routines.length === 1;
  const card = alone ? width - space.xl * 2 : width * 0.76;
  return (
    <View style={styles.block}>
      <View style={styles.heading}>
        <Text variant="name" accessibilityRole="header">
          Tus rutinas
        </Text>
        <TextLink label="Ver todas" onPress={() => router.push('/rutinas')} />
      </View>
      <ScrollView
        horizontal
        scrollEnabled={!alone}
        showsHorizontalScrollIndicator={false}
        snapToInterval={card + space.md}
        decelerationRate="fast"
        style={styles.bleed}
        contentContainerStyle={styles.cards}
      >
        {routines.map((routine) => (
          <RoutineHero
            key={routine.id}
            routineId={routine.id}
            title={routine.title}
            subtitle={routineSubtitle(routine)}
            onPress={() => router.push(`/rutinas/${routine.id}`)}
            width={card}
            starting={starting === routine.id}
            onStart={() => start(routine.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

/** Cuántas entran en Forja: el resto está en "Ver todas". */
const ROUTINES = 4;

function Week({ forge }: { forge: Forge }) {
  return (
    <Plate>
      <WeekStrip
        days={forge.week.map(toDayCell)}
        dates={forge.week.map(({ date }) => Number(date.slice(8)))}
        todayIndex={forge.week.findIndex((day) => day.isToday)}
        goal={{ done: forge.trainedThisWeek, target: forge.weeklyGoal }}
        shields={forge.shields}
      />
    </Plate>
  );
}

const WEEKS = 8;
const PACE_DAYS = 30;

/** Qué trabajaste estos días y cuántos kilos moviste por semana. Sin entrenos todavía, no aparece. */
function Progress({ userId }: { userId: string | undefined }) {
  const muscles = useWeekMuscles(userId);
  const stats = useUserStats(userId).data;
  const weeks = stats ? weeklyVolumes(stats.calendar, stats.today, WEEKS) : [];
  const pace = stats ? trainingPace(stats.calendar, stats.today, PACE_DAYS) : null;
  return (
    <>
      {pace?.points.some(({ loadKg }) => loadKg > 0) ? <PaceChart pace={pace} /> : null}
      {muscles ? <MusclePlate title="Últimos 7 días" week={muscles} mine /> : null}
      {weeks.some(({ volumeKg }) => volumeKg > 0) ? <VolumeChart weeks={weeks} /> : null}
    </>
  );
}

/** Lo mismo que `Mood` mientras llegan los datos. */
function StreakSkeleton() {
  const styles = useStyles();
  return (
    <View style={styles.mood}>
      <Skeleton width="62%" height={30} />
      <Skeleton width="80%" height={18} />
    </View>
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
  screen: { gap: 0, paddingTop: 0, paddingHorizontal: space.xl },
  top: {
    zIndex: 1,
    paddingTop: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  date: { flex: 1 },
  block: { gap: space.sm },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bleed: { marginHorizontal: -space.xl },
  cards: { gap: space.md, paddingHorizontal: space.xl },
  streak: { alignSelf: 'flex-start', paddingTop: space.sm },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  gauge: { width: 86, height: 86, alignItems: 'center', justifyContent: 'center', padding: 10 },
  mood: { gap: space.sm },
  start: { gap: space.md, marginVertical: space.sm },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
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
