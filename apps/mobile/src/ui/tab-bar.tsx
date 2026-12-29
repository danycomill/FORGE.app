import type { BottomTabBarProps, TabsScreenOptions } from 'expo-router/js-tabs';
import { Plus, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { springs } from './motion';

import { Text } from './text';
import { iconSize, iconStroke, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Ícono de una tab: más oscuro y con el trazo más firme si está activa. */
export function TabGlyph({ icon: Icon, focused }: { icon: LucideIcon; focused: boolean }) {
  const { colors } = useTheme();
  const hop = useSharedValue(0);
  useEffect(() => {
    // Al elegirla, el ícono da un golpe de martillo.
    if (focused) {
      hop.value = withSequence(withTiming(1, { duration: 90 }), withSpring(0, springs.pop));
    }
  }, [focused, hop]);
  const strike = useAnimatedStyle(() => ({
    transform: [{ translateY: -hop.value * 4 }, { rotate: `${-hop.value * 10}deg` }],
  }));
  return (
    <Animated.View style={strike}>
      <Icon
        color={focused ? colors.text : colors.textTertiary}
        size={iconSize.tab}
        strokeWidth={focused ? iconStroke.bold : iconStroke.regular}
      />
    </Animated.View>
  );
}

/** Ícono Lucide para `tabBarIcon`. */
export function tabIcon(Icon: LucideIcon): TabsScreenOptions['tabBarIcon'] {
  return function TabIcon({ focused }) {
    return <TabGlyph icon={Icon} focused={focused} />;
  };
}

type TabItem = {
  key: string;
  label: string;
  icon: ReactNode;
  focused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  testID?: string;
};

type TabBarRowProps = {
  tabs: readonly TabItem[];
  /** El "+" no es una tab: abre lo que se puede empezar. */
  onPressCreate: () => void;
};

/** Las tabs a los costados y el "+" al medio, en cinco lugares iguales. */
export function TabBarRow({ tabs, onPressCreate }: TabBarRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const middle = Math.ceil(tabs.length / 2);
  const focusedTab = tabs.findIndex(({ focused }) => focused);
  // El "+" ocupa el lugar del medio.
  const place = focusedTab < middle ? focusedTab : focusedTab + 1;
  const [width, setWidth] = useState(0);
  const slot = width / (tabs.length + 1);
  const at = useSharedValue(place);
  useEffect(() => {
    if (place >= 0) at.value = withSpring(place, springs.move);
  }, [at, place]);
  const pill = useAnimatedStyle(() => ({
    transform: [{ translateX: at.value * slot + (slot - PILL) / 2 }],
  }));

  const items = tabs.map(({ key, label, icon, focused, onPress, onLongPress, testID }) => (
    <Touch
      key={key}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tab}
    >
      <View style={styles.glyph}>{icon}</View>
      <Text
        variant="tab"
        tone={focused ? 'primary' : 'tertiary'}
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
      >
        {label}
      </Text>
    </Touch>
  ));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={styles.row}
    >
      {width > 0 && focusedTab >= 0 ? <Animated.View style={[styles.pill, pill]} /> : null}
      {items.slice(0, middle)}
      <Touch
        accessibilityRole="button"
        accessibilityLabel="Crear"
        onPress={onPressCreate}
        style={styles.tab}
      >
        <View style={styles.plus}>
          <Plus color={colors.onCream} size={iconSize.tab} strokeWidth={iconStroke.bold} />
        </View>
      </Touch>
      {items.slice(middle)}
    </View>
  );
}

type TabBarProps = BottomTabBarProps & Pick<TabBarRowProps, 'onPressCreate'>;

/** Barra de abajo, de borde a borde. Las rutas con `href: null` no se muestran. */
export function TabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  onPressCreate,
}: TabBarProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const focusedKey = state.routes[state.index]?.key;

  const tabs = state.routes
    .filter((route) => descriptors[route.key]?.options.hidden !== true)
    .map(({ key, name }): TabItem => {
      const options = descriptors[key]?.options;
      const focused = key === focusedKey;
      return {
        key,
        label: options?.title ?? name,
        icon: options?.tabBarIcon?.({
          focused,
          color: focused ? colors.text : colors.textTertiary,
          size: iconSize.tab,
        }),
        focused,
        testID: options?.tabBarButtonTestID,
        onPress: () => {
          const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(key);
        },
        onLongPress: () => {
          emitter.emit({ type: 'tabLongPress', target: key });
        },
      };
    });

  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      <TabBarRow tabs={tabs} onPressCreate={onPressCreate} />
    </View>
  );
}

/** La pastilla detrás del ícono elegido: se desliza de una tab a la otra. */
const PILL = 56;

const useStyles = makeStyles(({ colors }) => ({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bar,
  },
  row: { height: size.tabBar, flexDirection: 'row', alignItems: 'center' },
  tab: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  glyph: { height: 32, justifyContent: 'center' },
  pill: {
    position: 'absolute',
    left: 0,
    top: 7,
    width: PILL,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  plus: {
    width: size.avatar,
    height: size.avatar - space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.cream,
  },
}));
