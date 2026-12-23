import type { UserList } from '@forge/shared';
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { router } from 'expo-router';
import { WifiOff } from 'lucide-react-native';
import type { ReactElement } from 'react';

import { useKeyboardHeight } from '@/lib/keyboard';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { personDetail } from '@/lib/users';
import { EmptyState, Skeleton } from '@/ui/feedback';
import { PagedList } from '@/ui/paged-list';
import { PersonRow } from '@/ui/profile';
import { useBottomSpace } from '@/ui/screen';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

import { Follow } from './follow';

type PeopleListProps = {
  list: UseInfiniteQueryResult<InfiniteData<UserList>>;
  /** Título arriba de la primera persona. */
  header?: ReactElement;
  /** Qué mostrar si no hay nadie. */
  empty: ReactElement;
  /** Mensaje para mostrar si no se pudo seguir a alguien. */
  onError: (message: string) => void;
};

/** Personas (T-16, T-19): cada fila abre su perfil y tiene el botón para seguirla. */
export function PeopleList({ list, header, empty, onError }: PeopleListProps) {
  const styles = useStyles();
  // Al buscar, el teclado tapa el final de la lista: le suma ese alto y se cierra al deslizar.
  const paddingBottom = useBottomSpace() + useKeyboardHeight();
  const myId = useSession((s) => s.user?.id);
  const people = list.data?.pages.flatMap((page) => page.items) ?? [];

  if (list.isPending) return [1, 2, 3, 4].map((i) => <Skeleton key={i} height={46} />);
  if (people.length === 0) {
    if (!list.error) return empty;
    return (
      <EmptyState
        icon={WifiOff}
        title="No pudimos cargar la lista"
        message={errorMessage(list.error)}
        action={{
          label: list.isFetching ? 'Cargando…' : 'Reintentar',
          onPress: () => void list.refetch(),
        }}
      />
    );
  }
  return (
    <PagedList
      pages={list}
      data={people}
      keyExtractor={(person) => person.id}
      contentContainerStyle={[styles.list, { paddingBottom }]}
      keyboardDismissMode="on-drag"
      // Mientras llega lo que se acaba de buscar, quedan los resultados anteriores apagados.
      style={list.isPlaceholderData && styles.old}
      ListHeaderComponent={header}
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
                onError={onError}
              />
            )
          }
        />
      )}
    />
  );
}

const useStyles = makeStyles(() => ({
  list: { gap: space.lg, paddingTop: space.xs },
  old: { opacity: 0.5 },
}));
