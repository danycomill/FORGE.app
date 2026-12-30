import { View } from 'react-native';

import { Avatar } from './avatar';
import type { MapSpot } from './territory-map.types';
import { Text } from './text';
import { radius, shadow, space } from './theme';
import { makeStyles } from './theme-provider';

const MIN = 38;
const MAX = 62;

/** Más grande con más terreno: de 0,1 km² a 100 km² recorre todos los tamaños. */
export const spotSize = (areaM2: number): number =>
  Math.round(MIN + (MAX - MIN) * Math.min(1, Math.max(0, Math.log10(areaM2 / 1e5) / 3)));

/** Un lugar conquistado, visto de lejos: la cara de quien más tiene y cuánto hay. */
export function SpotBubble({ areaM2, areaLabel, people, color, face, dot }: Omit<MapSpot, 'key'>) {
  const styles = useStyles();
  if (dot) return <View style={[styles.dot, { backgroundColor: color }]} />;
  return (
    <View style={styles.spot}>
      <View style={[styles.ring, { backgroundColor: color }]}>
        <View style={styles.gap}>
          <Avatar name={face.name} uri={face.uri} size={spotSize(areaM2)} />
        </View>
        {people > 1 ? (
          <View style={styles.more}>
            <Text variant="caption">+{people - 1}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.label}>
        <Text variant="caption" numberOfLines={1}>
          {areaLabel}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  spot: { alignItems: 'center' },
  dot: {
    width: 16,
    height: 16,
    borderRadius: radius.pill,
    borderWidth: 2.5,
    borderColor: colors.surface,
    boxShadow: shadow.card,
  },
  ring: { padding: 3, borderRadius: radius.pill, boxShadow: shadow.card },
  gap: { padding: 2, borderRadius: radius.pill, backgroundColor: colors.surface },
  more: {
    position: 'absolute',
    top: -6,
    right: -12,
    paddingHorizontal: space.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
  label: {
    marginTop: -space.sm,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    boxShadow: shadow.card,
  },
}));
