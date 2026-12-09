import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';

/** Arena. Provisoria: el hub de duelos llega en T-22. */
export default function ArenaScreen() {
  return (
    <Screen>
      <Text variant="title">Arena</Text>
      <Text tone="secondary">Los duelos 1 vs 1 con la cámara llegan en T-22.</Text>
    </Screen>
  );
}
