import { openURL } from 'expo-linking';
import { router } from 'expo-router';
import { Bell, ChevronRight, MapPin, ShieldCheck } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { config, privacyUrl } from '@/lib/config';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { useUpdateMe, useUserProfile } from '@/lib/users';
import { Avatar } from '@/ui/avatar';
import { BackLink } from '@/ui/back-link';
import { Toast } from '@/ui/feedback';
import { GoalPicker } from '@/ui/goal-picker';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { iconSize, radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { ThemeSwitch } from '@/ui/theme-switch';

/** Ajustes (docs/16 §8): tu perfil, tu gym, la meta semanal, el tema y cerrar sesión. */
export default function AjustesScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const user = useSession((state) => state.user);
  const logout = useSession((state) => state.logout);
  const { data: profile } = useUserProfile(user?.id);
  const save = useUpdateMe();
  const [leaving, setLeaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);

  // La meta queda elegida al tocarla. Si no se pudo guardar, vuelve sola a la de antes.
  const goal = (save.isPending ? save.variables.weeklyGoal : undefined) ?? user?.weeklyGoal;

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader title="Ajustes" />

        {user ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Editar perfil"
            onPress={() => router.push('/ajustes/perfil')}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <Avatar name={user.displayName} uri={user.avatarUrl} />
            <View style={styles.flex}>
              <Text variant="cardTitle">{user.displayName}</Text>
              <Text variant="bodySm" tone="secondary">
                @{user.username} · Editar perfil
              </Text>
            </View>
            <ChevronRight color={colors.textSecondary} size={iconSize.row} />
          </Pressable>
        ) : null}

        {profile ? (
          <Section title="Tu gym">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={profile.gym ? 'Cambiar mi gym' : 'Elegir mi gym'}
              onPress={() => router.push('/ajustes/gym')}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
            >
              <MapPin color={colors.fire} size={iconSize.row} />
              <View style={styles.flex}>
                <Text variant="cardTitle">{profile.gym?.name ?? 'Sin gym todavía'}</Text>
                <Text variant="bodySm" tone="secondary">
                  {profile.gym
                    ? `${profile.gym.city} · Cambiar`
                    : 'Elígelo para verificar tus entrenos'}
                </Text>
              </View>
              <ChevronRight color={colors.textSecondary} size={iconSize.row} />
            </Pressable>
          </Section>
        ) : null}

        {goal ? (
          <Section title="Meta semanal">
            <GoalPicker
              value={goal}
              onChange={(weeklyGoal) => {
                if (weeklyGoal === goal) return;
                save.mutate({ weeklyGoal }, { onError: (error) => setNotice(errorMessage(error)) });
              }}
            />
            <Text variant="bodySm" tone="secondary">
              Los días por semana que mantienen viva tu racha. El cambio vale desde esta semana.
            </Text>
          </Section>
        ) : null}

        <Section title="Avisos">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/ajustes/notificaciones')}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <Bell color={colors.fire} size={iconSize.row} />
            <View style={styles.flex}>
              <Text variant="cardTitle">Notificaciones</Text>
              <Text variant="bodySm" tone="secondary">
                Elige qué te avisamos
              </Text>
            </View>
            <ChevronRight color={colors.textSecondary} size={iconSize.row} />
          </Pressable>
        </Section>

        <Section title="Tema">
          <ThemeSwitch />
        </Section>

        <Pressable
          accessibilityRole="link"
          onPress={() => void openURL(privacyUrl)}
          style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        >
          <ShieldCheck color={colors.fire} size={iconSize.row} />
          <View style={styles.flex}>
            <Text variant="cardTitle">Privacidad</Text>
            <Text variant="bodySm" tone="secondary">
              Qué guardamos y quién lo ve
            </Text>
          </View>
          <ChevronRight color={colors.textSecondary} size={iconSize.row} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={leaving}
          onPress={async () => {
            setLeaving(true);
            await logout();
          }}
          style={({ pressed }) => [styles.card, styles.logout, pressed && styles.pressed]}
        >
          <Text variant="cardTitle" tone="danger">
            {leaving ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </Text>
        </Pressable>

        <Text variant="bodySm" tone="tertiary">
          Entorno: {config.appEnv} · API: {config.apiUrl}
        </Text>
        {__DEV__ ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/dev/ui')}>
            <Text variant="cardTitle" tone="amber">
              Ver design system
            </Text>
          </Pressable>
        ) : null}
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  section: { gap: space.sm, paddingTop: space.sm },
  logout: { marginTop: space.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.item,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
}));
