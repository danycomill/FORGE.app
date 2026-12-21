import { Bell } from 'lucide-react-native';

import { BackLink } from '@/ui/back-link';
import { EmptyState } from '@/ui/feedback';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';

/** Lo que abre la campana de Forja (T-15). Los eventos llegan con T-25: hasta entonces está vacía. */
export default function NotificacionesScreen() {
  return (
    <Screen withTabBar={false} scroll>
      <BackLink />
      <ScreenHeader title="Notificaciones" />
      <EmptyState
        icon={Bell}
        title="No tienes notificaciones"
        message="Por ahora todo tranquilo. A entrenar."
      />
    </Screen>
  );
}
