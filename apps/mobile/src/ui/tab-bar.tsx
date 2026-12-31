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

import { BottomFade } from './sky';
import { Text } from './text';
import { iconSize, iconStroke, radius, shadow, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Ícono de una tab: más oscuro y con el trazo más firme si está activa. */
export function TabGlyph({ icon: Icon, focused }: { icon: LucideIcon; focused: boolean }) {
  const { colors } = useTheme();
  const hop = useSharedValue(0);
  useEffect(() => {
    // Al elegirla, el ícono da un saltito.
    if (focused) {
      hop.value = withSequence(withTiming(1, { duration: 90 }), withSpring(0, springs.pop));
    }
  }, [focused, hop]);
  const strike = useAnimatedStyle(() => ({
    transform: [{ translateY: -hop.value * 3 }],
  }));
  return (
    <Animated.View style={strike}>
      <Icon
        color={focused ? colors.fire : colors.textTertiary}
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
        tone={focused ? 'fire' : 'tertiary'}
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
          <Plus color={colors.onHeat} size={iconSize.tab} strokeWidth={iconStroke.bold} />
        </View>
      </Touch>
      {items.slice(middle)}
    </View>
  );
}

type TabBarProps = BottomTabBarProps &
  Pick<TabBarRowProps, 'onPressCreate'> & {
    /** Lo que está en curso, apoyado sobre la barra. */
    above?: ReactNode;
  };

/** Barra de abajo, flotando sobre el contenido. Las rutas con `href: null` no se muestran. */
export function TabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  onPressCreate,
  above,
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
          color: focused ? colors.fire : colors.textTertiary,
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
    <>
      {/* La lista se apaga antes de llegar a la barra: nada queda asomando debajo. */}
      <BottomFade height={insets.bottom + size.tabBarGap + size.tabBar + space.xl} />
      <View
        pointerEvents="box-none"
        style={[styles.above, { bottom: insets.bottom + size.tabBarGap + size.tabBar + space.sm }]}
      >
        {above}
      </View>
      <View style={[styles.bar, { bottom: insets.bottom + size.tabBarGap }]}>
        <TabBarRow tabs={tabs} onPressCreate={onPressCreate} />
      </View>
    </>
  );
}

/** La pastilla detrás del ícono elegido: se desliza de una tab a la otra. */
const PILL = 56;

const useStyles = makeStyles(({ colors }) => ({
  above: { position: 'absolute', left: space.lg, right: space.lg },
  bar: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    paddingHorizontal: space.xs,
    borderRadius: radius.sheet,
    borderColor: colors.border,
    borderWidth: 1,
    backgroundColor: colors.surface,
    boxShadow: shadow.float,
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
    top: 8,
    width: PILL,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: 'transparent',
  },
  plus: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
}));
