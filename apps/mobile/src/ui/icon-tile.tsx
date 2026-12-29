import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { iconSize, size } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type IconTileProps = {
  icon: LucideIcon;
  /** Un logro o lo que está pasando ahora: encendido. */
  hot?: boolean;
};

/** El ícono al comienzo de una fila, alineado con los avatares de las otras. */
export function IconTile({ icon: Icon, hot = false }: IconTileProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.tile}>
      <Icon color={hot ? colors.fire : colors.text} size={iconSize.tab} />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  tile: { width: size.avatar, height: size.avatar, alignItems: 'center', justifyContent: 'center' },
}));
