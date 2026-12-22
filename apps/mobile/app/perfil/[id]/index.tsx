import { useLocalSearchParams } from 'expo-router';

import { ProfileScreen } from '@/features/profile/profile-screen';

/** El perfil de una persona. Con mi propio id se ve como `/perfil`. */
export default function PerfilScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProfileScreen userId={id} />;
}
