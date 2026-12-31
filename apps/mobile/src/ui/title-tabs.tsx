import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { timings } from './motion';
import { Text } from './text';
import { size, space } from './theme';
import { makeStyles } from './theme-provider';

type TitleTabsProps = {
  options: readonly { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
};

/** Dos vistas de la misma pantalla, dichas en su título: la elegida se lee fuerte y la otra espera. */
export function TitleTabs({ options, value, onChange }: TitleTabsProps) {
  const styles = useStyles();
  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {options.map(({ key, label }) => (
        <TitleTab key={key} label={label} selected={key === value} onPress={() => onChange(key)} />
      ))}
    </View>
  );
}

type TitleTabProps = { label: string; selected: boolean; onPress: () => void };

function TitleTab({ label, selected, onPress }: TitleTabProps) {
  const styles = useStyles();
  const mark = useAnimatedStyle(() => ({
    opacity: withTiming(selected ? 1 : 0, timings.enter),
    transform: [{ scaleX: withTiming(selected ? 1 : 0.4, timings.enter) }],
  }));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.tab}
    >
      <Text variant="name" tone={selected ? 'primary' : 'tertiary'} maxFontSizeMultiplier={1.3}>
        {label}
      </Text>
      <Animated.View style={[styles.mark, mark]} />
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', gap: space.xl },
  tab: { minHeight: size.touch, justifyContent: 'center' },
  mark: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 4,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.heat,
    transformOrigin: 'left center',
  },
}));
