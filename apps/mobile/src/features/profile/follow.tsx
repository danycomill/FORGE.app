import { errorMessage } from '@/lib/query';
import { useFollow } from '@/lib/users';
import { FollowButton } from '@/ui/profile';

type FollowProps = {
  userId: string;
  name: string;
  following: boolean;
  /** Mensaje para mostrar si no se pudo: el botón ya volvió a como estaba. */
  onError: (message: string) => void;
};

/** Seguir o dejar de seguir a alguien, desde su perfil o desde una lista. */
export function Follow({ userId, name, following, onError }: FollowProps) {
  const follow = useFollow(userId);
  return (
    <FollowButton
      name={name}
      following={following}
      onPress={() =>
        follow.mutate(!following, { onError: (error) => onError(errorMessage(error)) })
      }
    />
  );
}
