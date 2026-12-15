import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { config } from '@/lib/config';
import { useSession } from '@/lib/session';
import { Avatar } from '@/ui/avatar';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { ThemeSwitch } from '@/ui/theme-switch';

/** Ajustes (docs/16 §8). T-07 trae tema y cerrar sesión; perfil, gym, meta y privacidad llegan con T-16. */
export default function AjustesScreen() {
  const styles = useStyles();
  const user = useSession((state) => state.user);
  const logout = useSession((state) => state.logout);
  const [leaving, setLeaving] = useState(false);

  return (
    <Screen withTabBar={false} scroll>
      <Pressable accessibilityRole="button" onPress={() => router.back()}>
        <Text variant="cardTitle" tone="secondary">
          ‹ Volver
        </Text>
      </Pressable>
      <Text variant="title">Ajustes</Text>

      {user ? (
        <View style={styles.card}>
          <Avatar name={user.displayName} uri={user.avatarUrl} />
          <View style={styles.flex}>
            <Text variant="cardTitle">{user.displayName}</Text>
            <Text variant="bodySm" tone="secondary">
              @{user.username} · meta {user.weeklyGoal} días por semana
            </Text>
          </View>
        </View>
      ) : null}

      <Text variant="label" tone="secondary">
        Tema
      </Text>
      <ThemeSwitch />

      <Pressable
        accessibilityRole="button"
        disabled={leaving}
        onPress={async () => {
          setLeaving(true);
          await logout();
        }}
        style={styles.card}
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
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
}));
