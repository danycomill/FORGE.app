import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { iconSize, radius, size } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type IconTileProps = {
  icon: LucideIcon;
  /** Un logro o lo que está pasando ahora: fondo tostado. */
  hot?: boolean;
};

/** El cuadrado con un ícono al comienzo de una tarjeta (pantalla 02). */
export function IconTile({ icon: Icon, hot = false }: IconTileProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.tile, hot && styles.hot]}>
      <Icon color={colors.amberText} size={iconSize.tile} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  tile: {
    width: size.iconTile,
    height: size.iconTile,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
    backgroundColor: colors.track,
  },
  hot: { backgroundColor: colors.hotSurfaceStrong },
}));
