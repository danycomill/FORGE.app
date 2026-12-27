import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { pickPhoto, uploadPhoto } from '@/lib/photos';
import { errorMessage } from '@/lib/query';
import { useUpdateMe } from '@/lib/users';

import { Avatar } from './avatar';
import { TextLink } from './buttons';
import { Text } from './text';
import { size, space } from './theme';

type AvatarPickerProps = { name: string; uri?: string | null; title?: string };

/** Tu foto con sus acciones (Ajustes y onboarding). Se guarda al elegirla. */
export function AvatarPicker({ name, uri, title }: AvatarPickerProps) {
  const save = useUpdateMe();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (nextUrl: () => Promise<string | null | undefined>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const avatarUrl = await nextUrl();
      if (avatarUrl !== undefined) await save.mutateAsync({ avatarUrl });
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  };

  const change = () =>
    void run(async () => {
      const photo = await pickPhoto('avatar');
      return photo ? uploadPhoto('avatar', photo) : undefined;
    });

  return (
    <View style={styles.row}>
      <Avatar name={name} uri={uri} size={size.avatarProfile} />
      <View style={styles.side}>
        {title ? <Text variant="cardTitle">{title}</Text> : null}
        {busy ? (
          <Text variant="bodySm" tone="secondary" accessibilityLiveRegion="polite">
            Guardando tu foto…
          </Text>
        ) : (
          <View style={styles.actions}>
            <TextLink label={uri ? 'Cambiar foto' : 'Subir una foto'} onPress={change} />
            {uri ? (
              <TextLink label="Quitar" onPress={() => void run(() => Promise.resolve(null))} />
            ) : null}
          </View>
        )}
        {error ? (
          <Text variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  side: { flex: 1, gap: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xl },
});
