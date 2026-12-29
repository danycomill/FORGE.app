import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { springs } from './motion';
import { Text, useFitLabel } from './text';
import { radius, size, space } from './theme';
import { makeStyles } from './theme-provider';

type SegmentedControlProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

const INSET = 3;

/** Una de pocas opciones. La marca se desliza de una a otra y se puede interrumpir. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const styles = useStyles();
  const fit = useFitLabel();
  const [width, setWidth] = useState(0);
  const index = options.findIndex((option) => option.value === value);
  const segment = Math.max(0, (width - INSET * 2) / options.length);
  const position = useSharedValue(index);

  useEffect(() => {
    position.value = withSpring(index, springs.move);
  }, [index, position]);

  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * segment }],
  }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={styles.track}
    >
      {segment > 0 && index >= 0 ? (
        <Animated.View style={[styles.thumb, { width: segment }, thumb]} />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => onChange(option.value)}
            style={styles.segment}
          >
            <Text
              variant="label"
              tone={selected ? 'primary' : 'secondary'}
              style={styles.label}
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

const useStyles = makeStyles(({ colors, scheme }) => ({
  track: {
    height: size.touch - space.xs,
    flexDirection: 'row',
    padding: INSET,
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  thumb: {
    position: 'absolute',
    top: INSET,
    bottom: INSET,
    left: INSET,
    borderRadius: radius.pill,
    backgroundColor: colors.thumb,
    shadowColor: colors.shadow,
    shadowOpacity: scheme === 'dark' ? 0 : 0.12,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xs,
  },
  label: { textAlign: 'center' },
}));
