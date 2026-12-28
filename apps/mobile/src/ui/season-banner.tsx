import { LinearGradient } from 'expo-linear-gradient';
import { Trophy } from 'lucide-react-native';
import { View } from 'react-native';

import { IconTile } from './icon-tile';
import { Text } from './text';
import { fonts, radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type SeasonBannerProps = {
  /** "Temporada 4 · Verano". */
  title: string;
  message: string;
  daysLeft: number;
};

/** La temporada de Ligas: el trofeo, qué está en juego y cuántos días quedan (pantalla 03). */
export function SeasonBanner({ title, message, daysLeft }: SeasonBannerProps) {
  const { gradients } = useTheme();
  const styles = useStyles();
  const left = daysLeft === 1 ? 'resta' : 'restan';

  return (
    <LinearGradient
      accessible
      accessibilityLabel={`${title}. ${message}. ${left} ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}`}
      colors={gradients.hotTile}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={styles.banner}
    >
      <IconTile icon={Trophy} primary />
      <View style={styles.text}>
        <Text variant="label" tone="amber">
          {title}
        </Text>
        <Text variant="rowTitle" style={styles.message}>
          {message}
        </Text>
      </View>
      <View style={styles.left}>
        <Text variant="number">{daysLeft}d</Text>
        <Text variant="tab" tone="secondary" style={styles.unit}>
          {left}
        </Text>
      </View>
    </LinearGradient>
  );
}

const useStyles = makeStyles(({ colors, gradients }) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md + 2,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.item,
    borderWidth: 1,
    borderColor: colors.hotBorder,
    // El degradé no llega abajo del borde: sin esto se vería sobre el fondo de la pantalla.
    backgroundColor: gradients.hotTile[0],
  },
  text: { flex: 1, gap: space.xs - 1 },
  // Más junto que en una fila: dos líneas ocupan poco más que el trofeo.
  message: { lineHeight: 18 },
  left: { alignItems: 'center' },
  unit: { fontFamily: fonts.text },
}));
