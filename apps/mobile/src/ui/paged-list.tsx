import type { UseInfiniteQueryResult } from '@tanstack/react-query';
import type { ReactElement, Ref } from 'react';
import { ActivityIndicator, FlatList, type FlatListProps } from 'react-native';

import { Retry } from './feedback';
import { useTheme } from './theme-provider';

type PagedListProps<T> = Omit<FlatListProps<T>, 'onEndReached' | 'ListFooterComponent'> & {
  ref?: Ref<FlatList<T>>;
  /** La consulta paginada de donde salen las filas. */
  pages: Pick<
    UseInfiniteQueryResult,
    | 'fetchNextPage'
    | 'hasNextPage'
    | 'isFetching'
    | 'isFetchingNextPage'
    | 'isFetchNextPageError'
    | 'refetch'
  >;
  /** Lo que va debajo de la última fila cuando ya no queda nada por cargar. */
  end?: ReactElement;
};

/** Lista que se carga de a páginas: al llegar al final pide otra, y si falla ofrece reintentar. */
export function PagedList<T>({ pages, end, ...props }: PagedListProps<T>) {
  const { colors } = useTheme();
  const { hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError } = pages;

  const loadMore = async () => {
    // Después de un error espera a "Reintentar": si no, sin señal estaría pidiendo sin parar.
    if (!hasNextPage || isFetchingNextPage || isFetchNextPageError) return;
    // Si la lista se está refrescando, espera a que termine: pedir otra página lo cancelaría.
    if (isFetching) await pages.refetch({ cancelRefetch: false });
    await pages.fetchNextPage({ cancelRefetch: false });
  };

  return (
    <FlatList
      // Si `renderItem` no cambió, las filas que ya están no se vuelven a dibujar.
      strictMode
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onEndReachedThreshold={0.5}
      onEndReached={() => void loadMore()}
      ListFooterComponent={
        isFetchNextPageError ? (
          <Retry
            message="No pudimos cargar más."
            loading={isFetchingNextPage}
            onPress={() => void pages.fetchNextPage()}
          />
        ) : isFetchingNextPage ? (
          <ActivityIndicator color={colors.fire} />
        ) : hasNextPage ? undefined : (
          end
        )
      }
      {...props}
    />
  );
}
