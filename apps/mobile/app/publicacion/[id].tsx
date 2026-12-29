import { commentMaxLength, formatAgo } from '@forge/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { MessageCircleOff, WifiOff } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  View,
  type FlatList,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ask } from '@/lib/dialog';
import { PostView } from '@/features/social/post-view';
import { ApiRequestError } from '@/lib/api';
import { useNow } from '@/lib/clock';
import { useComments, useDeletePost, usePost, type ShownComment } from '@/lib/feed';
import { pickPhoto, type Photo } from '@/lib/photos';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { BackLink, goBack } from '@/ui/back-link';
import { TextLink } from '@/ui/buttons';
import { EmptyState, Retry, Toast } from '@/ui/feedback';
import { PagedList } from '@/ui/paged-list';
import { CommentInput, CommentRow, PostSkeleton } from '@/ui/post';
import { SectionHeader } from '@/ui/profile';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

/** Una publicación con sus comentarios (T-19). */
export default function PublicacionScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const myId = useSession((s) => s.user?.id);
  const { data: post, error, isFetching, refetch } = usePost(id);
  const { comments, send, remove, ...pages } = useComments(id);
  const now = useNow(60_000);
  const list = useRef<FlatList<ShownComment>>(null);
  const input = useRef<TextInputInstance>(null);
  /** Recién comentó: cuando su comentario entra en la lista, se baja hasta él. */
  const goToEnd = useRef(false);
  const deletePost = useDeletePost(id);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);

  const onSend = async () => {
    const comment = text.trim();
    const attached = photo;
    setText('');
    setPhoto(null);
    goToEnd.current = true;
    try {
      await send(comment, attached);
    } catch (reason) {
      goToEnd.current = false;
      // Vuelve al campo, junto con lo que haya escrito mientras tanto.
      setText((typed) => [typed, comment].filter(Boolean).join('\n'));
      setPhoto((picked) => picked ?? attached);
      setNotice(errorMessage(reason));
    }
  };

  const onPickPhoto = async () => {
    try {
      const picked = await pickPhoto('comment_image');
      if (picked) setPhoto(picked);
    } catch (reason) {
      setNotice(errorMessage(reason));
    }
  };

  const onDeletePost = () =>
    ask('¿Borrar la publicación?', 'Se borran la foto y sus comentarios.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () =>
          deletePost.mutate(undefined, {
            onSuccess: goBack,
            onError: (reason) => setNotice(errorMessage(reason)),
          }),
      },
    ]);

  const onDelete = (comment: ShownComment) =>
    ask('¿Borrar el comentario?', 'No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => remove(comment.id).catch((reason) => setNotice(errorMessage(reason))),
      },
    ]);

  if (error instanceof ApiRequestError && error.status === 404) {
    return (
      <Screen withTabBar={false}>
        <BackLink />
        <EmptyState icon={MessageCircleOff} title="Esta publicación ya no existe" />
      </Screen>
    );
  }
  if (error && !post) {
    return (
      <Screen withTabBar={false}>
        <BackLink />
        <EmptyState
          icon={WifiOff}
          title="No pudimos cargar la publicación"
          message={errorMessage(error)}
          action={{
            label: isFetching ? 'Cargando…' : 'Reintentar',
            onPress: () => {
              void refetch();
              void pages.refetch();
            },
          }}
        />
      </Screen>
    );
  }

  return (
    // La barra para escribir ya deja lugar para los botones del sistema, que el teclado tapa.
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={-insets.bottom}
      style={styles.root}
    >
      <Screen withTabBar={false} style={styles.screen}>
        <BackLink />
        <PagedList
          ref={list}
          pages={pages}
          data={comments}
          keyExtractor={(comment) => comment.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => {
            if (!goToEnd.current) return;
            goToEnd.current = false;
            // El `scrollToEnd` de FlatList estima los altos: con un comentario sin medir, sube.
            list.current?.getScrollResponder()?.scrollToEnd({ animated: true });
          }}
          ListHeaderComponent={
            <View style={styles.list}>
              {post ? (
                <PostView
                  full
                  post={post}
                  now={now}
                  onComments={() => input.current?.focus()}
                  onError={setNotice}
                />
              ) : (
                <PostSkeleton />
              )}
              {post?.type === 'photo' && post.author.id === myId ? (
                <View style={styles.delete}>
                  <TextLink
                    danger
                    disabled={deletePost.isPending}
                    label={deletePost.isPending ? 'Borrando…' : 'Borrar la publicación'}
                    onPress={onDeletePost}
                  />
                </View>
              ) : null}
              {comments.length > 0 ? <SectionHeader title="Comentarios" /> : null}
            </View>
          }
          ListEmptyComponent={
            pages.isPending ? (
              <ActivityIndicator color={colors.fire} />
            ) : pages.error ? (
              <Retry
                message="No pudimos cargar los comentarios."
                loading={pages.isFetching}
                onPress={() => void pages.refetch()}
              />
            ) : (
              <Text variant="bodySm" tone="secondary" style={styles.empty}>
                Todavía no hay comentarios. Escribe el primero.
              </Text>
            )
          }
          renderItem={({ item }) => (
            <CommentRow
              author={{ name: item.author.displayName, uri: item.author.avatarUrl }}
              text={item.text}
              photo={item.imageUrl}
              when={item.sending ? 'Enviando…' : formatAgo(new Date(item.createdAt), new Date(now))}
              sending={item.sending}
              onAuthor={() => router.push(`/perfil/${item.author.id}`)}
              onDelete={
                !item.sending && (item.author.id === myId || post?.author.id === myId)
                  ? () => onDelete(item)
                  : undefined
              }
            />
          )}
        />
      </Screen>
      <View style={[styles.bar, { paddingBottom: insets.bottom + space.md }]}>
        <CommentInput
          ref={input}
          value={text}
          onChangeText={setText}
          maxLength={commentMaxLength}
          photo={photo?.uri}
          onPickPhoto={() => void onPickPhoto()}
          onRemovePhoto={() => setPhoto(null)}
          onSend={() => void onSend()}
        />
      </View>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  // La lista llega hasta la barra para escribir.
  screen: { paddingBottom: 0 },
  list: { gap: space.xl, paddingBottom: space.sm },
  delete: { alignItems: 'flex-start' },
  empty: { paddingVertical: space.md },
  bar: {
    paddingTop: space.md,
    paddingHorizontal: space.xl,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
}));
