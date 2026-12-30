import { postTextMaxLength, type Post } from '@forge/shared';
import { useLocalSearchParams } from 'expo-router';
import { ImagePlus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';

import { PostMedia } from '@/features/social/post-view';
import { useEditPost, usePost } from '@/lib/feed';
import { pickPhoto, type Photo as PickedPhoto } from '@/lib/photos';
import { errorMessage } from '@/lib/query';
import { BackLink, goBack } from '@/ui/back-link';
import { LightButton } from '@/ui/buttons';
import { EmptyState, Skeleton } from '@/ui/feedback';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Sumarle una foto y unas palabras a una publicación mía, o cambiarlas (T-18). */
export default function EditarPublicacionScreen() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: post, error, refetch } = usePost(id);
  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader title={post?.workout?.title ?? 'Tu publicación'} />
        {post ? (
          <Form post={post} />
        ) : error ? (
          <EmptyState
            broken
            title="No pudimos cargar la publicación"
            message={errorMessage(error)}
            action={{ label: 'Reintentar', onPress: () => void refetch() }}
          />
        ) : (
          <Skeleton height={360} />
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Form({ post }: { post: Post }) {
  const styles = useStyles();
  const edit = useEditPost(post.id);
  /** `undefined`: la que ya tenía. `null`: sin foto. */
  const [photo, setPhoto] = useState<PickedPhoto | null>();
  const [text, setText] = useState(post.text ?? '');
  const [error, setError] = useState<string | null>(null);
  const shown = photo === undefined ? post.imageUrl : photo?.uri;

  const pick = async () => {
    setError(null);
    try {
      const picked = await pickPhoto('post_image');
      if (picked) setPhoto(picked);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  };

  const onSave = () => {
    setError(null);
    edit.mutate(
      { photo, text: text.trim() },
      { onSuccess: goBack, onError: (reason) => setError(errorMessage(reason)) },
    );
  };

  return (
    <>
      {/* La portada, tal como la van a ver: la foto entra en el mismo lugar. */}
      <View style={styles.bleed}>
        <PostMedia moving post={{ ...post, imageUrl: shown ?? null }} />
      </View>
      <View style={styles.buttons}>
        <LightButton
          icon={ImagePlus}
          label={shown ? 'Cambiar la foto' : 'Elegir una foto'}
          disabled={edit.isPending}
          onPress={() => void pick()}
        />
        {shown && post.type === 'workout' ? (
          <LightButton
            icon={Trash2}
            label="Quitar la foto"
            disabled={edit.isPending}
            onPress={() => setPhoto(null)}
          />
        ) : null}
      </View>
      {post.type === 'workout' ? (
        <Text variant="bodySm" tone="secondary">
          La foto va en la portada de tu entreno. La ven las mismas personas que ven el entreno.
        </Text>
      ) : null}
      <TextField
        label="Texto (opcional)"
        placeholder="¿Cómo te fue?"
        multiline
        maxLength={postTextMaxLength}
        value={text}
        onChangeText={setText}
      />
      {error ? (
        <Text tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <PrimaryButton
        label={edit.isPending ? 'Guardando…' : 'Guardar'}
        busy={edit.isPending}
        onPress={onSave}
      />
    </>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1, backgroundColor: colors.bg },
  bleed: { marginHorizontal: -space.xl },
  buttons: { gap: space.sm },
}));
