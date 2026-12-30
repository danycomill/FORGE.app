import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { springs } from './motion';
import { radius, size } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
};

const WIDTH = 52;
const HEIGHT = 32;
const INSET = 3;
const KNOB = HEIGHT - INSET * 2;

/** Interruptor, igual en los dos sistemas. */
export function Toggle({ value, onValueChange, accessibilityLabel }: ToggleProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const on = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    on.value = withSpring(value ? 1 : 0, springs.move);
  }, [value, on]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.value, [0, 1], [colors.switchOff, colors.live]),
  }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: on.value * (WIDTH - KNOB - INSET * 2) }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      onPress={() => onValueChange(!value)}
      style={styles.touch}
    >
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.knob, knob]} />
      </Animated.View>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  touch: { minWidth: WIDTH, minHeight: size.touch, justifyContent: 'center' },
  track: { width: WIDTH, height: HEIGHT, padding: INSET, borderRadius: radius.pill },
  knob: { width: KNOB, height: KNOB, borderRadius: radius.pill, backgroundColor: colors.onSwitch },
}));
