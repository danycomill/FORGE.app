import { Play } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';

import { Forged } from './forged';
import { Text } from './text';
import { iconSize, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

type RoutineRowProps = {
  title: string;
  /** "5 ejercicios · Publicada · 3 copias". */
  subtitle: string;
  /** Abre el detalle. Sin esto, el toque le llega a lo que la contiene (una publicación). */
  onPress?: () => void;
  /** Empezarla sin pasar por el detalle. */
  onStart: () => void;
  starting?: boolean;
};

/** Rutina en una lista: tocarla abre el detalle y el botón de play la empieza. */
export function RoutineRow({ title, subtitle, onPress, onStart, starting }: RoutineRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const text = (
    <>
      <Text variant="cardTitle" numberOfLines={2}>
        {title}
      </Text>
      <Text variant="bodySm" tone="secondary">
        {subtitle}
      </Text>
    </>
  );

  return (
    <View style={styles.row}>
      <View style={styles.tile}>
        <Forged name="plan" size={TILE * 0.82} />
      </View>
      {onPress ? (
        <Touch
          sink="row"
          accessibilityRole="button"
          accessibilityLabel={`${title}, ${subtitle}`}
          onPress={onPress}
          style={styles.text}
        >
          {text}
        </Touch>
      ) : (
        <View style={styles.text}>{text}</View>
      )}
      <Touch
        accessibilityRole="button"
        accessibilityLabel={`Empezar ${title}`}
        disabled={starting}
        onPress={onStart}
        style={styles.play}
      >
        {starting ? (
          <ActivityIndicator color={colors.fire} />
        ) : (
          <Play color={colors.fire} fill={colors.fire} size={iconSize.row} />
        )}
      </Touch>
    </View>
  );
}

const TILE = 56;

const useStyles = makeStyles(({ colors }) => ({
  row: { minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1, justifyContent: 'center', gap: 2, paddingVertical: space.md },
  tile: {
    width: TILE,
    height: TILE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.anvil,
  },
  play: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
}));
