import { router } from 'expo-router';
import { Users, WifiOff } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { personDetail, usePeople, useUserProfile, type PeopleList } from '@/lib/users';
import { BackLink } from '@/ui/back-link';
import { EmptyState, Skeleton, Toast } from '@/ui/feedback';
import { PersonRow } from '@/ui/profile';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

import { Follow } from './follow';

const copy: Record<PeopleList, { title: string; mine: [string, string]; theirs: string }> = {
  followers: {
    title: 'Seguidores',
    mine: ['Todavía no te sigue nadie', 'Cuando alguien te siga, aparece aquí.'],
    theirs: 'Todavía no tiene seguidores',
  },
  following: {
    title: 'Siguiendo',
    mine: ['Todavía no sigues a nadie', 'Las personas que sigas aparecen aquí.'],
    theirs: 'Todavía no sigue a nadie',
  },
};

/** Seguidores o seguidos de una persona (T-16). Cada fila abre su perfil y se puede seguir. */
export function PeopleScreen({ userId, list }: { userId: string; list: PeopleList }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const myId = useSession((s) => s.user?.id);
  const owner = useUserProfile(userId).data;
  const { data, error, isPending, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    usePeople(userId, list);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  const people = data?.pages.flatMap((page) => page.items) ?? [];
  const { title, mine, theirs } = copy[list];
  const [emptyTitle, emptyMessage] = userId === myId ? mine : [theirs];

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} style={styles.screen}>
        <BackLink />
        <ScreenHeader title={title} subtitle={owner?.displayName} />
        {isPending ? (
          [1, 2, 3, 4].map((i) => <Skeleton key={i} height={46} />)
        ) : error && people.length === 0 ? (
          <EmptyState
            icon={WifiOff}
            title="No pudimos cargar la lista"
            message={errorMessage(error)}
            action={{ label: 'Reintentar', onPress: () => void refetch() }}
          />
        ) : (
          <FlatList
            data={people}
            keyExtractor={(person) => person.id}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + space.lg }]}
            showsVerticalScrollIndicator={false}
            onEndReachedThreshold={0.5}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
            }}
            ListEmptyComponent={
              <EmptyState icon={Users} title={emptyTitle} message={emptyMessage} />
            }
            ListFooterComponent={
              isFetchingNextPage ? <ActivityIndicator color={colors.fire} /> : undefined
            }
            renderItem={({ item }) => (
              <PersonRow
                name={item.displayName}
                uri={item.avatarUrl}
                detail={personDetail(item.username, item.gymName)}
                onPress={() => router.push(`/perfil/${item.id}`)}
                action={
                  item.id === myId ? null : (
                    <Follow
                      userId={item.id}
                      name={item.displayName}
                      following={item.isFollowing}
                      onError={setNotice}
                    />
                  )
                }
              />
            )}
          />
        )}
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  // La lista llega hasta el borde de abajo.
  screen: { paddingBottom: 0 },
  list: { gap: space.lg, paddingTop: space.xs },
}));
