import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';

import { Composer } from '@/features/social/composer';
import { usePublishPhoto } from '@/lib/feed';
import { pickPhoto, type Photo as PickedPhoto } from '@/lib/photos';
import { errorMessage } from '@/lib/query';
import { BackLink } from '@/ui/back-link';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { makeStyles } from '@/ui/theme-provider';

/** Publicar una foto en Social (T-18): del entreno, del recorrido o de lo que sea. */
export default function PublicarScreen() {
  const styles = useStyles();
  const publish = usePublishPhoto();
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    setError(null);
    try {
      const picked = await pickPhoto('post_image');
      if (picked) setPhoto(picked);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  };

  const onPublish = () => {
    if (!photo) return;
    setError(null);
    publish.mutate(
      { photo, text: text.trim() },
      {
        onSuccess: () => router.back(),
        onError: (reason) => setError(errorMessage(reason)),
      },
    );
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader title="Publicar" />
        <Composer
          text={text}
          onChangeText={setText}
          photo={photo?.uri}
          onPick={() => void pick()}
          onRemove={() => setPhoto(null)}
          disabled={publish.isPending}
        />
        {/* Arriba del botón: debajo quedaba fuera de la pantalla. */}
        {error ? (
          <Text tone="danger" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <PrimaryButton
          heat
          disabled={!photo}
          label={publish.isPending ? 'Publicando…' : 'Publicar'}
          busy={publish.isPending}
          onPress={onPublish}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1, backgroundColor: colors.bg },
}));
