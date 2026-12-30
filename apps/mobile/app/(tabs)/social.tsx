import type { FeedScope } from '@forge/shared';
import { router, useScrollToTop } from 'expo-router';
import { ImagePlus, Search } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshControl, View, type FlatList } from 'react-native';

import { useOnScreen } from '@/features/social/on-screen';
import { FeedPost } from '@/features/social/post-view';
import { useNow } from '@/lib/clock';
import { refreshFeed, useFeed } from '@/lib/feed';
import { useFriendsTraining } from '@/lib/forge';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { useUserProfile } from '@/lib/users';
import { IconButton, TextLink } from '@/ui/buttons';
import { EmptyState, Toast } from '@/ui/feedback';
import { LiveAvatars } from '@/ui/friends';
import { PagedList } from '@/ui/paged-list';
import { PostSkeleton } from '@/ui/post';
import { Screen, useBottomSpace } from '@/ui/screen';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { TitleTabs } from '@/ui/title-tabs';

const openSearch = () => router.push('/buscar');

const SCOPES = [
  { key: 'following', label: 'Siguiendo' },
  { key: 'gym', label: 'Tu gym' },
];

const showOnScreen = ({ viewableItems }: { viewableItems: readonly { item: string }[] }) =>
  useOnScreen.setState({ ids: viewableItems.map(({ item }) => item) });

/** Social (T-19): lo que hizo la gente que sigo o la de mi gym. */
export default function SocialScreen() {
  const styles = useStyles();
  const [scope, setScope] = useState<FeedScope>('following');
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  return (
    <View style={styles.root}>
      <Screen
        style={styles.screen}
        header={
          <View style={styles.top}>
            <TitleTabs
              options={SCOPES}
              value={scope}
              onChange={(key) => setScope(key === 'gym' ? 'gym' : 'following')}
            />
            <View style={styles.actions}>
              <IconButton
                icon={ImagePlus}
                accessibilityLabel="Publicar una foto"
                onPress={() => router.push('/publicar')}
              />
              <IconButton icon={Search} accessibilityLabel="Buscar personas" onPress={openSearch} />
            </View>
          </View>
        }
      >
        <Feed key={scope} scope={scope} onError={setNotice} />
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

function Feed({ scope, onError }: { scope: FeedScope; onError: (message: string) => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const paddingBottom = useBottomSpace(true);
  const feed = useFeed(scope);
  const friends = useFriendsTraining();
  const now = useNow(60_000);
  const [refreshing, setRefreshing] = useState(false);
  // Tocar la tab estando en ella vuelve arriba.
  const list = useRef<FlatList<string>>(null);
  useScrollToTop(list);
  useEffect(() => () => useOnScreen.setState({ ids: [] }), []);

  const refresh = async () => {
    setRefreshing(true);
    void friends.refetch();
    try {
      await refreshFeed(scope);
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      setRefreshing(false);
    }
  };

  const postIds = feed.data?.pages.flatMap((page) => page.ids) ?? [];
  const training =
    scope === 'following'
      ? (friends.data?.items ?? []).map(({ user }) => ({
          id: user.id,
          name: user.displayName,
          uri: user.avatarUrl,
        }))
      : [];

  return (
    <PagedList
      ref={list}
      pages={feed}
      data={postIds}
      keyExtractor={(postId) => postId}
      renderItem={({ item }) => <FeedPost postId={item} now={now} onError={onError} />}
      ItemSeparatorComponent={Gap}
      viewabilityConfig={VISIBLE}
      onViewableItemsChanged={showOnScreen}
      contentContainerStyle={[styles.list, { paddingBottom }]}
      // Lo nuevo entra arriba sin mover lo que se está leyendo; arriba de todo, se muestra.
      maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 0 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          tintColor={colors.fire}
          colors={[colors.fire]}
          progressBackgroundColor={colors.control}
        />
      }
      ListHeaderComponent={
        training.length > 0 ? (
          <View style={styles.live}>
            <LiveAvatars people={training} onPress={(id) => router.push(`/perfil/${id}`)} />
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        feed.isPending ? (
          <View style={styles.skeletons}>
            <PostSkeleton />
            <PostSkeleton />
          </View>
        ) : (
          <View style={styles.inside}>
            {feed.error ? (
              <EmptyState
                broken
                title="No pudimos cargar el feed"
                message={errorMessage(feed.error)}
                action={{
                  label: feed.isFetching ? 'Cargando…' : 'Reintentar',
                  onPress: () => void feed.refetch(),
                }}
              />
            ) : scope === 'gym' ? (
              <EmptyGym />
            ) : (
              <EmptyState
                title="Tu feed está vacío"
                message="Sigue a tus amigos y a la gente de tu gym: sus entrenos, récords y rutinas aparecen aquí."
                action={{ label: 'Buscar personas', onPress: openSearch }}
              />
            )}
          </View>
        )
      }
      end={
        postIds.length > 0 ? (
          <View style={[styles.inside, styles.end]}>
            <Text variant="bodySm" tone="secondary">
              Ya viste todo.
            </Text>
            <TextLink label="Buscar personas" onPress={openSearch} />
          </View>
        ) : undefined
      }
    />
  );
}

/** Nadie de mi gym publicó, o todavía no elegí uno. */
function EmptyGym() {
  const myId = useSession((s) => s.user?.id);
  const profile = useUserProfile(myId).data;
  if (profile && !profile.gym) {
    return (
      <EmptyState
        title="Elige tu gym"
        message="Aquí vas a ver los entrenos y récords de la gente que entrena donde tú."
        action={{ label: 'Elegir mi gym', onPress: () => router.push('/ajustes/gym') }}
      />
    );
  }
  return (
    <EmptyState
      title="Nadie de tu gym publicó todavía"
      message="Cuando alguien termine un entreno o bata un récord, aparece aquí."
      action={{ label: 'Buscar personas', onPress: openSearch }}
    />
  );
}

const VISIBLE = { itemVisiblePercentThreshold: 55 };

function Gap() {
  const styles = useStyles();
  return <View style={styles.gap} />;
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  // La lista ocupa toda la pantalla: las fotos van de borde a borde.
  screen: { paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0 },
  top: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
  },
  actions: { flexDirection: 'row', gap: space.sm },
  list: { paddingTop: space.sm },
  live: { paddingHorizontal: space.xl, paddingBottom: space.xl },
  skeletons: { gap: space.xxl },
  inside: { paddingHorizontal: space.xl },
  gap: { height: space.xxl },
  end: { alignItems: 'flex-start', gap: space.md, paddingVertical: space.xl },
}));
