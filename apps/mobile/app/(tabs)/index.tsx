import { router } from 'expo-router';
import { Dumbbell } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { formatClock } from '@/lib/labels';
import { useWorkout } from '@/lib/workout';
import { Avatar } from '@/ui/avatar';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { useSecondsSince } from '@/ui/workout';

/** Si la app se cerró con un entreno a medias, al abrirla se vuelve a él una sola vez (T-11). */
let resumedOnLaunch = false;

/** Forja (Home). Provisoria: la pantalla del Figma 01 llega en T-15. */
export default function ForjaScreen() {
  const active = useWorkout((s) => (s.outbox.finish || s.outbox.discard ? null : s.active));

  useEffect(() => {
    // navigate y no push: si la abrió el aviso del descanso, los dos piden la misma pantalla.
    if (active && !resumedOnLaunch) router.navigate('/entreno');
    resumedOnLaunch = true;
    // Solo al montar: después, minimizar el entreno tiene que dejarte en Forja.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title">FORGE</Text>
        <Avatar
          name="Tú"
          ring
          accessibilityLabel="Abrir tu perfil"
          onPress={() => router.push('/perfil')}
        />
      </View>
      {active ? <ActiveWorkoutCard startedAt={active.startedAt} title={active.title} /> : null}
      <Text tone="secondary">Tu racha, tu semana y el botón para entrenar llegan en T-15.</Text>
    </Screen>
  );
}

function ActiveWorkoutCard({ startedAt, title }: { startedAt: string; title: string }) {
  const { colors } = useTheme();
  const card = useCardStyles();
  const seconds = useSecondsSince(startedAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver al entreno en curso"
      onPress={() => router.push('/entreno')}
      style={({ pressed }) => [card.card, pressed && card.pressed]}
    >
      <View style={card.icon}>
        <Dumbbell color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
      </View>
      <View style={card.flex}>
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

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

const useCardStyles = makeStyles(({ colors }) => ({
  card: {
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
  icon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
    backgroundColor: colors.hotSurfaceStrong,
  },
  flex: { flex: 1, gap: space.xs },
}));
