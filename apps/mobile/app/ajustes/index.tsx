import { AthletePicker } from '@/ui/athlete-picker';
import { useAthleteSex, saveAthleteSex } from '@/lib/athlete';
import { openURL } from 'expo-linking';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { config, privacyUrl } from '@/lib/config';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { useUpdateMe, useUserProfile } from '@/lib/users';
import { Avatar } from '@/ui/avatar';
import { BackLink } from '@/ui/back-link';
import { TextLink } from '@/ui/buttons';
import { Toast } from '@/ui/feedback';
import { GoalPicker } from '@/ui/goal-picker';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SettingsGroup, SettingsRow } from '@/ui/settings-group';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { ThemeSwitch } from '@/ui/theme-switch';

/** Ajustes (docs/16 §8): tu perfil, tu gym, la meta semanal, el tema y cerrar sesión. */
export default function AjustesScreen() {
  const styles = useStyles();
  const sex = useAthleteSex();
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
      <Screen withTabBar={false} scroll sky="ice" style={styles.screen}>
        <BackLink />
        <ScreenHeader title="Ajustes" />

        {user ? (
          <SettingsGroup>
            <SettingsRow
              left={<Avatar name={user.displayName} uri={user.avatarUrl} />}
              title={user.displayName}
              detail={`@${user.username} · Editar perfil`}
              accessibilityLabel="Editar perfil"
              onPress={() => router.push('/ajustes/perfil')}
            />
            {profile ? (
              <SettingsRow
                object="pin"
                title={profile.gym?.name ?? 'Sin gym todavía'}
                detail={
                  profile.gym
                    ? `Tu gym · ${profile.gym.city} · Cambiar`
                    : 'Elígelo para verificar tus entrenos'
                }
                accessibilityLabel={profile.gym ? 'Cambiar mi gym' : 'Elegir mi gym'}
                onPress={() => router.push('/ajustes/gym')}
              />
            ) : null}
          </SettingsGroup>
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

        {user && (
          <Section title="Imágenes de ejercicios">
            <AthletePicker value={sex} onChange={(v) => saveAthleteSex(user.id, v)} />
          </Section>
        )}
        <Section title="Tema">
          <ThemeSwitch />
        </Section>

        <SettingsGroup>
          <SettingsRow
            object="bell"
            title="Notificaciones"
            detail="Elige qué te avisamos"
            onPress={() => router.push('/ajustes/notificaciones')}
          />
          <SettingsRow
            role="link"
            object="shield"
            title="Privacidad"
            detail="Qué guardamos y quién lo ve"
            onPress={() => void openURL(privacyUrl)}
          />
        </SettingsGroup>

        <SettingsGroup>
          <SettingsRow
            danger
            title={leaving ? 'Cerrando sesión…' : 'Cerrar sesión'}
            disabled={leaving}
            onPress={() => {
              setLeaving(true);
              void logout();
            }}
          />
        </SettingsGroup>

        <Text variant="caption" tone="tertiary">
          Entorno: {config.appEnv} · API: {config.apiUrl}
        </Text>
        {__DEV__ ? (
          <View style={styles.dev}>
            <TextLink label="Ver design system" onPress={() => router.push('/dev/ui')} />
          </View>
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
      <Text variant="label" tone="secondary" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  screen: { gap: space.xl },
  section: { gap: space.sm },
  dev: { alignItems: 'flex-start' },
}));
