import type { Gym } from '@forge/shared';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet } from 'react-native';

import { saveMyGym } from '@/lib/gyms';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { useUserProfile } from '@/lib/users';
import { BackLink } from '@/ui/back-link';
import { GymPicker } from '@/ui/gym-picker';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';

/** Cambiar mi gym (T-10): la misma búsqueda que en el onboarding. */
export default function CambiarGymScreen() {
  const userId = useSession((s) => s.user?.id);
  const { data: profile } = useUserProfile(userId);
  // `undefined`: todavía no tocó nada, vale el gym guardado.
  const [picked, setPicked] = useState<Gym | null | undefined>(undefined);
  const [adding, setAdding] = useState(false);
  const save = useMutation({ mutationFn: saveMyGym, onSuccess: () => router.back() });

  const current = profile?.gym ?? null;
  const gym = picked === undefined ? current : picked;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader object="pin" title="Tu gym" />
        {profile ? (
          <>
            <GymPicker
              value={gym}
              onChange={setPicked}
              creating={adding}
              onCreatingChange={setAdding}
              disabled={save.isPending}
            />
            {save.error ? <Text tone="danger">{errorMessage(save.error)}</Text> : null}
            {adding ? null : (
              <PrimaryButton
                label={save.isPending ? 'Guardando…' : gym ? 'Guardar' : 'Quedar sin gym'}
                disabled={save.isPending || gym?.id === current?.id}
                onPress={() => save.mutate(gym?.id ?? null)}
              />
            )}
          </>
        ) : (
          <Text tone="secondary">Esperando conexión…</Text>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
