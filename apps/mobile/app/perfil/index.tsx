import { ProfileScreen } from '@/features/profile/profile-screen';
import { useSession } from '@/lib/session';

/** Mi perfil. Se abre desde el avatar de Forja, como pantalla del stack raíz. */
export default function MiPerfilScreen() {
  return <ProfileScreen userId={useSession((s) => s.user?.id)} />;
}
