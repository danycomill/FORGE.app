import { postTextMaxLength } from '@forge/shared';
import { router } from 'expo-router';
import { ImagePlus } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet } from 'react-native';

import { usePublishPhoto } from '@/lib/feed';
import { pickPhoto, type Photo as PickedPhoto } from '@/lib/photos';
import { errorMessage } from '@/lib/query';
import { BackLink } from '@/ui/back-link';
import { LightButton } from '@/ui/buttons';
import { Photo } from '@/ui/photo';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';

/** Publicar una foto en Social (T-18): del entreno, del recorrido o de lo que sea. */
export default function PublicarScreen() {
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
        {photo ? (
          <Photo uri={photo.uri} label="La foto que elegiste" zoom />
        ) : (
          <Text tone="secondary">
            Comparte tu entreno, el recorrido que corriste o a tu gente. La ven quienes te siguen.
          </Text>
        )}
        <LightButton
          icon={ImagePlus}
          label={photo ? 'Elegir otra foto' : 'Elegir una foto'}
          disabled={publish.isPending}
          onPress={() => void pick()}
        />
        {photo ? (
          <TextField
            label="Texto (opcional)"
            placeholder="¿Qué quieres contar?"
            multiline
            maxLength={postTextMaxLength}
            value={text}
            onChangeText={setText}
          />
        ) : null}
        {/* Arriba del botón: debajo quedaba fuera de la pantalla. */}
        {error ? (
          <Text tone="danger" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        {photo ? (
          <PrimaryButton
            label={publish.isPending ? 'Publicando…' : 'Publicar'}
            disabled={publish.isPending}
            onPress={onPublish}
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
