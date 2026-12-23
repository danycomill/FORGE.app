import { Pressable, View } from 'react-native';

import { Text, useFitLabel } from './text';
import { fonts, radius, space } from './theme';
import { makeStyles } from './theme-provider';

type SegmentedControlProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Pista `segmentTrack` con segmentos; el activo va en `cream` (Amigos · Ciudad · País · Mundo). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const styles = useStyles();
  const fit = useFitLabel();

  return (
    <View accessibilityRole="tablist" style={styles.track}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text
              variant="rowTitle"
              tone={selected ? 'onCream' : 'secondary'}
              style={[styles.label, !selected && styles.idle]}
              {...fit}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  track: {
    flexDirection: 'row',
    padding: space.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.segmentTrack,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.sm + 1,
    paddingHorizontal: space.xs,
    borderRadius: radius.pill,
  },
  selected: { backgroundColor: colors.cream },
  label: { textAlign: 'center' },
  idle: { fontFamily: fonts.textMedium },
}));
