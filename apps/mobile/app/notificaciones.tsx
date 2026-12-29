import { formatAgo, notificationPath, notificationText, type AppNotification } from '@forge/shared';
import { router } from 'expo-router';
import { Bell, Flame, WifiOff } from 'lucide-react-native';
import { useEffect } from 'react';
import { RefreshControl, View } from 'react-native';

import { PushPrompt } from '@/features/notifications/push-prompt';
import { useNow } from '@/lib/clock';
import { markAllRead, useNotifications } from '@/lib/notifications';
import { errorMessage } from '@/lib/query';
import { Avatar } from '@/ui/avatar';
import { BackLink } from '@/ui/back-link';
import { EmptyState, RowsSkeleton } from '@/ui/feedback';
import { IconTile } from '@/ui/icon-tile';
import { PagedList } from '@/ui/paged-list';
import { Screen, useBottomSpace } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

/** Lo que abre la campana de Forja (T-25): seguidores, chispas, comentarios y racha. */
export default function NotificacionesScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const paddingBottom = useBottomSpace();
  const now = useNow(60_000);
  const list = useNotifications();
  const items = list.data?.pages.flatMap((page) => page.items) ?? [];
  const { dataUpdatedAt } = list;

  useEffect(() => {
    if (dataUpdatedAt > 0) void markAllRead();
  }, [dataUpdatedAt]);

  return (
    <Screen withTabBar={false} style={styles.screen}>
      <BackLink />
      <ScreenHeader title="Notificaciones" />
      <PushPrompt />
      {list.isPending ? (
        <RowsSkeleton />
      ) : items.length === 0 ? (
        list.error ? (
          <EmptyState
            icon={WifiOff}
            title="No pudimos cargar tus notificaciones"
            message={errorMessage(list.error)}
            action={{
              label: list.isFetching ? 'Cargando…' : 'Reintentar',
              onPress: () => void list.refetch(),
            }}
          />
        ) : (
          <EmptyState
            icon={Bell}
            title="No tienes notificaciones"
            message="Cuando alguien te siga, te comente o te dé una chispa, aparece aquí."
          />
        )
      ) : (
        <PagedList
          pages={list}
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom }}
          refreshControl={
            <RefreshControl
              refreshing={list.isRefetching && !list.isFetchingNextPage}
              onRefresh={() => void list.refetch()}
              tintColor={colors.fire}
              colors={[colors.fire]}
              progressBackgroundColor={colors.surface}
            />
          }
          renderItem={({ item }) => <Row item={item} now={now} />}
        />
      )}
    </Screen>
  );
}

function Row({ item, now }: { item: AppNotification; now: number }) {
  const styles = useStyles();
  const { type, actor, count, postId, read, at } = item;
  const { body } = notificationText({ type, actorName: actor?.displayName ?? null, count });
  const when = formatAgo(new Date(at), new Date(now));
  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      accessibilityLabel={[read ? null : 'Nueva', body, when].filter(Boolean).join('. ')}
      onPress={() => router.push(notificationPath({ type, postId, actorId: actor?.id ?? null }))}
      style={styles.row}
    >
      {actor ? (
        <Avatar name={actor.displayName} uri={actor.avatarUrl} />
      ) : (
        <IconTile icon={Flame} hot />
      )}
      <View style={styles.flex}>
        <Text variant={read ? 'body' : 'cardTitle'}>{body}</Text>
        <Text variant="caption" tone="secondary">
          {when}
        </Text>
      </View>
      {read ? null : <View style={styles.dot} />}
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  // La lista llega hasta el borde de abajo.
  screen: { paddingBottom: 0 },
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.heat },
}));
