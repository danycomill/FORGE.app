import type { UserListItem } from '@forge/shared';
import type { Prisma } from '../../generated/prisma/client';

/** Lo que se muestra de un usuario en listas, cards y posts. */
export const userSummarySelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

/** Un usuario en una lista, visto por `viewerId`: si lo sigue se resuelve en la misma consulta. */
export const userListItemSelect = (viewerId: string) =>
  ({
    ...userSummarySelect,
    gym: { select: { name: true } },
    followers: { where: { followerId: viewerId }, select: { followerId: true } },
  }) satisfies Prisma.UserSelect;

type UserListRow = Prisma.UserGetPayload<{ select: ReturnType<typeof userListItemSelect> }>;

export function toUserListItem({ gym, followers, ...user }: UserListRow): UserListItem {
  return { ...user, gymName: gym?.name ?? null, isFollowing: followers.length > 0 };
}
