import { QueryClient } from '@tanstack/react-query';

/** Cliente único de TanStack Query para toda la app. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
    // Un registro o un login no se reintentan solos: el usuario ve el error y decide.
    mutations: { retry: 0 },
  },
});
