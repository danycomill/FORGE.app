import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { iconSize, radius, size } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type IconTileProps = {
  icon: LucideIcon;
  /** Un logro o lo que está pasando ahora: fondo tostado. */
  hot?: boolean;
  /** Con el degradé del CTA (el trofeo de la temporada). */
  primary?: boolean;
};

/** El cuadrado con un ícono al comienzo de una tarjeta (pantallas 02 y 03). */
export function IconTile({ icon: Icon, hot = false, primary = false }: IconTileProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();

  if (primary) {
    return (
      <LinearGradient colors={gradients.primary} style={styles.tile}>
        <Icon color={colors.onAccent} size={iconSize.tile} />
      </LinearGradient>
    );
  }
  return (
    <View style={[styles.tile, styles.plain, hot && styles.hot]}>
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
  },
  plain: { backgroundColor: colors.track },
  hot: { backgroundColor: colors.hotSurfaceStrong },
}));
