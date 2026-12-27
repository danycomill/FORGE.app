import { router, useScrollToTop } from 'expo-router';
import { ImagePlus, Search, Users, WifiOff } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, View, type FlatList } from 'react-native';

import { FeedPost } from '@/features/social/post-view';
import { useNow } from '@/lib/clock';
import { refreshFeed, useFeed } from '@/lib/feed';
import { useFriendsTraining } from '@/lib/forge';
import { errorMessage } from '@/lib/query';
import { IconButton, TextLink } from '@/ui/buttons';
import { EmptyState, Toast } from '@/ui/feedback';
import { LiveAvatars } from '@/ui/friends';
import { PagedList } from '@/ui/paged-list';
import { PostSkeleton } from '@/ui/post';
import { Screen, useBottomSpace } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

const openSearch = () => router.push('/buscar');

/** Social (T-19): los entrenos, récords, rutinas y duelos propios y de quienes sigo. */
export default function SocialScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const paddingBottom = useBottomSpace(true);
  const feed = useFeed();
  const friends = useFriendsTraining();
  const now = useNow(60_000);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  // Tocar la tab estando en ella vuelve arriba.
  const list = useRef<FlatList<string>>(null);
  useScrollToTop(list);

  const refresh = async () => {
    setRefreshing(true);
    void friends.refetch();
    try {
      await refreshFeed();
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setRefreshing(false);
    }
  };

  const postIds = feed.data?.pages.flatMap((page) => page.ids) ?? [];
  const training = (friends.data?.items ?? []).map(({ user }) => ({
    id: user.id,
    name: user.displayName,
    uri: user.avatarUrl,
  }));

  return (
    <View style={styles.root}>
      <Screen style={styles.screen}>
        <PagedList
          ref={list}
          pages={feed}
          data={postIds}
          keyExtractor={(postId) => postId}
          renderItem={({ item }) => <FeedPost postId={item} now={now} onError={setNotice} />}
          contentContainerStyle={[styles.list, { paddingBottom }]}
          // Lo nuevo entra arriba sin mover lo que se está leyendo; arriba de todo, se muestra.
          maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 0 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.fire}
              colors={[colors.fire]}
              progressBackgroundColor={colors.surfaceRaised}
            />
          }
          ListHeaderComponent={
            <View style={styles.header}>
              <ScreenHeader
                title="Social"
                right={
                  <View style={styles.actions}>
                    <IconButton
                      icon={ImagePlus}
                      accessibilityLabel="Publicar una foto"
                      onPress={() => router.push('/publicar')}
                    />
                    <IconButton
                      icon={Search}
                      accessibilityLabel="Buscar personas"
                      onPress={openSearch}
                    />
                  </View>
                }
              />
              {training.length > 0 ? (
                <LiveAvatars people={training} onPress={(id) => router.push(`/perfil/${id}`)} />
              ) : null}
            </View>
          }
          ListEmptyComponent={
            feed.isPending ? (
              <View style={styles.header}>
                <PostSkeleton />
                <PostSkeleton />
              </View>
            ) : feed.error ? (
              <EmptyState
                icon={WifiOff}
                title="No pudimos cargar el feed"
                message={errorMessage(feed.error)}
                action={{
                  label: feed.isFetching ? 'Cargando…' : 'Reintentar',
                  onPress: () => void feed.refetch(),
                }}
              />
            ) : (
              <EmptyState
                icon={Users}
                title="Tu feed está vacío"
                message="Sigue a tus amigos y a la gente de tu gym: sus entrenos, récords y rutinas aparecen aquí."
                action={{ label: 'Buscar personas', onPress: openSearch }}
              />
            )
          }
          end={
            postIds.length > 0 ? (
              <View style={styles.end}>
                <Text variant="bodySm" tone="secondary">
                  Ya viste todo.
                </Text>
                <TextLink label="Buscar personas" onPress={openSearch} />
              </View>
            ) : undefined
          }
        />
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  // La lista ocupa toda la pantalla: el margen va adentro y se puede deslizar desde el borde.
  screen: { paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0 },
  list: { gap: space.lg, paddingTop: space.lg, paddingHorizontal: space.xl },
  header: { gap: space.lg },
  actions: { flexDirection: 'row', gap: space.sm },
  end: { alignItems: 'center', gap: space.xs, paddingVertical: space.sm },
}));
