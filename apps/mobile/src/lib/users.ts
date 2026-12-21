import { userProfileSchema } from '@forge/shared';
import { skipToken, useQuery } from '@tanstack/react-query';

import { api } from './api';

/** Perfil público de una persona (T-17): datos, gym y contadores. Sin id todavía, no pide nada. */
export function useUserProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['users', userId],
    queryFn: userId ? () => api(`/users/${userId}`, { schema: userProfileSchema }) : skipToken,
  });
}
