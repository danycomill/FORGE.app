import type { Post } from '@forge/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';

import { Composer } from '@/features/social/composer';
import { useEditPost, usePost } from '@/lib/feed';
import { pickPhoto, type Photo as PickedPhoto } from '@/lib/photos';
import { errorMessage } from '@/lib/query';
import { BackLink, goBack } from '@/ui/back-link';
import { EmptyState, Skeleton } from '@/ui/feedback';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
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
      <Composer
        text={text}
        onChangeText={setText}
        photo={shown ?? undefined}
        onPick={() => void pick()}
        onRemove={post.type === 'workout' ? () => setPhoto(null) : undefined}
        disabled={edit.isPending}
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
}));
