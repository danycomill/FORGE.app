import { BellRing } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { canPush, enablePush } from '@/lib/push';
import { TextLink } from '@/ui/buttons';
import { IconTile } from '@/ui/icon-tile';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Ofrece activar los avisos si el teléfono no los permite. Con permiso no muestra nada. */
export function PushPrompt() {
  const styles = useStyles();
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    const check = () => void canPush().then(setAllowed);
    check();
    // Puede volver de los ajustes del teléfono con el permiso cambiado.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => subscription.remove();
  }, []);

  if (allowed) return null;
  return (
    <View style={styles.card}>
      <IconTile icon={BellRing} hot />
      <View style={styles.text}>
        <Text variant="cardTitle">Entérate en el momento</Text>
        <Text variant="bodySm" tone="secondary">
          Seguidores, chispas, comentarios y tu racha en riesgo.
        </Text>
      </View>
      <TextLink label="Activar" onPress={() => void enablePush().then(setAllowed)} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.item,
    borderWidth: 1,
    borderColor: colors.hotBorder,
    backgroundColor: colors.hotSurface,
  },
  text: { flex: 1 },
}));
