import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { View } from 'react-native';

import { signOutEverywhere } from '@/features/auth/auth-api';
import { useSession } from '@/lib/session';
import { Avatar } from '@/ui/avatar';
import { BackHeader } from '@/ui/back-header';
import { LightButton } from '@/ui/buttons';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { TextLink } from '@/ui/text-link';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/**
 * Perfil: se abre desde el avatar de Forja, encima de las tabs. Provisoria: la pantalla del
 * Figma 08 llega en T-16. Desde acá se abren Ajustes y se cierra la sesión.
 */
export default function PerfilScreen() {
  const styles = useStyles();
  const user = useSession((state) => state.user);
  // Al cerrar sesión, el guard de rutas lleva a la bienvenida.
  const signOut = useMutation({ mutationFn: signOutEverywhere });

  return (
    <Screen withTabBar={false}>
      <BackHeader title="Perfil" />
      <View style={styles.identity}>
        <Avatar name={user?.displayName ?? 'Tú'} uri={user?.avatarUrl} size={96} ring />
        {user ? (
          <>
            <Text variant="name">{user.displayName}</Text>
            <Text tone="secondary">@{user.username}</Text>
          </>
        ) : null}
      </View>
      <Text tone="secondary" style={styles.center}>
        Tu calendario, tus récords y tu progreso llegan en T-16.
      </Text>
      <LightButton label="Ajustes" icon={Settings} onPress={() => router.push('/ajustes')} />
      <TextLink
        label={signOut.isPending ? 'Cerrando sesión…' : 'Cerrar sesión'}
        tone="danger"
        disabled={signOut.isPending}
        onPress={() => signOut.mutate()}
      />
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  identity: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
  center: { textAlign: 'center' },
}));
