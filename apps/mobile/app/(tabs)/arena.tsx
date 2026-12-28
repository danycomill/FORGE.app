import { Swords } from 'lucide-react-native';

import { EmptyState } from '@/ui/feedback';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';

/** Arena. Provisoria: el hub de duelos llega en T-22. */
export default function ArenaScreen() {
  return (
    <Screen>
      <ScreenHeader title="Arena" />
      <EmptyState
        icon={Swords}
        title="Los duelos llegan pronto"
        message="Podrás retar a tus amigos 1 vs 1 y la cámara contará las repeticiones."
      />
    </Screen>
  );
}
