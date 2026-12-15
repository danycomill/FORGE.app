import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { LogOut } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { authApi, signOutEverywhere } from '@/features/auth/auth-api';
import { config } from '@/lib/config';
import { errorMessage } from '@/lib/forms';
import { useSession } from '@/lib/session';
import { BackHeader } from '@/ui/back-header';
import { LightButton } from '@/ui/buttons';
import { Card } from '@/ui/card';
import { Toast } from '@/ui/feedback';
import { Screen } from '@/ui/screen';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { TextLink } from '@/ui/text-link';
import { ThemeSwitch } from '@/ui/theme-switch';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

const GOAL_OPTIONS = ['3', '4', '5', '6'].map((value) => ({ value, label: `${value} días` }));

type ToastState = { message: string; tone: 'success' | 'error' } | null;

/** Ajustes: cuenta, meta semanal, tema y cerrar sesión (docs/16 §8). */
export default function AjustesScreen() {
  const styles = useStyles();
  const user = useSession((state) => state.user);
  const setUser = useSession((state) => state.setUser);
  const [toast, setToast] = useState<ToastState>(null);

  const goal = useMutation({
    mutationFn: (weeklyGoal: number) => authApi.updateMe({ weeklyGoal }),
    onSuccess: (me) => {
      setUser(me);
      setToast({ message: 'Meta guardada', tone: 'success' });
    },
    onError: (error) => setToast({ message: errorMessage(error), tone: 'error' }),
  });

  // Al cerrar sesión, el guard de rutas lleva a la bienvenida.
  const signOut = useMutation({ mutationFn: signOutEverywhere });

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} scroll>
        <BackHeader title="Ajustes" />

        {user ? (
          <Section title="Cuenta">
            <Card>
              <Text variant="cardTitle">{user.displayName}</Text>
              <Text tone="secondary">@{user.username}</Text>
              <Text tone="secondary">{user.email}</Text>
            </Card>
          </Section>
        ) : null}

        <Section title="Meta semanal">
          <SegmentedControl
            options={GOAL_OPTIONS}
            value={String(user?.weeklyGoal ?? 4)}
            onChange={(value) => goal.mutate(Number(value))}
          />
        </Section>

        <Section title="Tema">
          <ThemeSwitch />
        </Section>

        {__DEV__ ? (
          <Section title="Desarrollo">
            <Text variant="bodySm" tone="tertiary">
              Entorno: {config.appEnv} · API: {config.apiUrl}
            </Text>
            <TextLink label="Ver design system" onPress={() => router.push('/dev/ui')} />
          </Section>
        ) : null}

        <LightButton
          label={signOut.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
          icon={LogOut}
          disabled={signOut.isPending}
          onPress={() => signOut.mutate()}
        />
      </Screen>
      <Toast
        message={toast?.message ?? ''}
        tone={toast?.tone}
        visible={toast !== null}
        onHide={() => setToast(null)}
      />
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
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

const useStyles = makeStyles(() => ({
  root: { flex: 1 },
  section: { gap: space.sm },
}));
