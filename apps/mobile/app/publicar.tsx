import { postTextMaxLength } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ImagePlus } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';

import { usePublishPhoto } from '@/lib/feed';
import { pickPhoto, type Photo as PickedPhoto } from '@/lib/photos';
import { errorMessage } from '@/lib/query';
import { BackLink } from '@/ui/back-link';
import { LightButton } from '@/ui/buttons';
import { Forged } from '@/ui/forged';
import { Photo } from '@/ui/photo';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { iconSize, radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

const CAMERA = 190;

/** Publicar una foto en Social (T-18): del entreno, del recorrido o de lo que sea. */
export default function PublicarScreen() {
  const { colors, gradients } = useTheme();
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
        {photo ? (
          <Photo uri={photo.uri} label="La foto que elegiste" zoom />
        ) : (
          <Touch
            sink="row"
            accessibilityRole="button"
            accessibilityLabel="Elegir una foto"
            onPress={() => void pick()}
            style={styles.pick}
          >
            <LinearGradient colors={gradients.stage} style={StyleSheet.absoluteFill} />
            <View style={styles.camera}>
              <Forged name="camera" size={CAMERA} alive />
            </View>
            <View style={styles.pickText}>
              <View style={styles.pickTitle}>
                <ImagePlus color={colors.onStage} size={iconSize.button} />
                <Text variant="name" tone="onStage">
                  Elegir una foto
                </Text>
              </View>
              <Text tone="onStageSoft">
                Comparte tu entreno, el recorrido que corriste o a tu gente. La ven quienes te
                siguen.
              </Text>
            </View>
          </Touch>
        )}
        {photo ? (
          <LightButton
            icon={ImagePlus}
            label="Elegir otra foto"
            disabled={publish.isPending}
            onPress={() => void pick()}
          />
        ) : null}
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
            busy={publish.isPending}
            onPress={onPublish}
          />
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1, backgroundColor: colors.bg },
  pick: {
    aspectRatio: 4 / 5,
    justifyContent: 'space-between',
    padding: space.xl,
    overflow: 'hidden',
    borderRadius: radius.surface,
    backgroundColor: colors.surface,
  },
  camera: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pickTitle: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pickText: { gap: space.sm },
}));
