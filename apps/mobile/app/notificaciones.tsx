import { formatAgo, notificationPath, notificationText, type AppNotification } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Flame, MessageCircle, UserPlus, type LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { PushPrompt } from '@/features/notifications/push-prompt';
import { useNow } from '@/lib/clock';
import { markAllRead, useNotifications } from '@/lib/notifications';
import { errorMessage } from '@/lib/query';
import { Avatar } from '@/ui/avatar';
import { BackLink } from '@/ui/back-link';
import { EmptyState, RowsSkeleton } from '@/ui/feedback';
import { Forged } from '@/ui/forged';
import { PagedList } from '@/ui/paged-list';
import { Screen, useBottomSpace } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { iconSize, iconStroke, radius, space } from '@/ui/theme';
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
      <ScreenHeader object="bell" title="Notificaciones" />
      <PushPrompt />
      {list.isPending ? (
        <RowsSkeleton />
      ) : items.length === 0 ? (
        list.error ? (
          <EmptyState
            object="broken"
            title="No pudimos cargar tus notificaciones"
            message={errorMessage(list.error)}
            action={{
              label: list.isFetching ? 'Cargando…' : 'Reintentar',
              onPress: () => void list.refetch(),
            }}
          />
        ) : (
          <EmptyState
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
          renderItem={({ item, index }) => (
            <>
              {index === 0 || items[index - 1]?.read !== item.read ? (
                <Text variant="name" accessibilityRole="header" style={styles.section}>
                  {item.read ? 'Anteriores' : 'Nuevas'}
                </Text>
              ) : null}
              <Row item={item} now={now} />
            </>
          )}
        />
      )}
    </Screen>
  );
}

const FACE = 54;

/** Qué pasó, sobre la cara de quien lo hizo. */
const badges: Partial<Record<AppNotification['type'], LucideIcon>> = {
  new_follower: UserPlus,
  likes: Flame,
  comments: MessageCircle,
};

function Row({ item, now }: { item: AppNotification; now: number }) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const { type, actor, count, postId, read, at } = item;
  const { body } = notificationText({ type, actorName: actor?.displayName ?? null, count });
  const Badge = badges[type];
  const when = formatAgo(new Date(at), new Date(now));
  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      accessibilityLabel={[read ? null : 'Nueva', body, when].filter(Boolean).join('. ')}
      onPress={() => router.push(notificationPath({ type, postId, actorId: actor?.id ?? null }))}
      style={[styles.row, !read && styles.fresh]}
    >
      {read ? null : <LinearGradient colors={gradients.hotPlate} style={StyleSheet.absoluteFill} />}
      {actor ? (
        <View>
          <Avatar name={actor.displayName} uri={actor.avatarUrl} size={FACE} />
          {Badge ? (
            <View style={[styles.badge, type === 'likes' && styles.hotBadge]}>
              <Badge
                color={type === 'likes' ? colors.onHeat : colors.text}
                size={iconSize.pill}
                strokeWidth={iconStroke.bold}
              />
            </View>
          ) : null}
        </View>
      ) : (
        <Forged name="anvil" size={FACE} />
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
  section: { paddingTop: space.lg, paddingBottom: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingVertical: space.md,
  },
  fresh: {
    overflow: 'hidden',
    marginBottom: space.sm,
    padding: space.lg,
    borderRadius: radius.surface,
    borderTopWidth: 1,
    borderTopColor: colors.edge,
  },
  badge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.bg,
    backgroundColor: colors.control,
  },
  hotBadge: { backgroundColor: colors.heat },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.heat },
}));
