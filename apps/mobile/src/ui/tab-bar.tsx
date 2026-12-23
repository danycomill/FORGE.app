import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps, TabsScreenOptions } from 'expo-router/js-tabs';
import { Plus, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from './text';
import { fonts, iconSize, iconStroke, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Ícono de una tab: `fire` si está activa, `textSecondary` si no. */
export function TabGlyph({ icon: Icon, focused }: { icon: LucideIcon; focused: boolean }) {
  const { colors } = useTheme();
  return <Icon color={focused ? colors.fire : colors.textSecondary} size={iconSize.tile} />;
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

type TabBarPillProps = {
  tabs: readonly TabItem[];
  /** El "+" central no es una tab: abre Empezar entreno · Empezar rutina · Retar a alguien. */
  onPressCreate: () => void;
};

/** La pastilla `surfaceRaised`: tabs a los costados y el "+" con degradé en el centro. */
export function TabBarPill({ tabs, onPressCreate }: TabBarPillProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const middle = Math.ceil(tabs.length / 2);

  const items = tabs.map(({ key, label, icon, focused, onPress, onLongPress, testID }) => (
    <Pressable
      key={key}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.tab}
    >
      {icon}
      <Text
        variant="tab"
        tone={focused ? 'primary' : 'secondary'}
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={focused && styles.focused}
      >
        {label}
      </Text>
    </Pressable>
  ));

  return (
    <View accessibilityRole="tablist" style={styles.bar}>
      {items.slice(0, middle)}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Crear"
        onPress={onPressCreate}
        style={styles.tab}
      >
        <LinearGradient
          colors={gradients.primary}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.plus}
        >
          <Plus color={colors.onAccent} size={iconSize.plus} strokeWidth={iconStroke.bold} />
        </LinearGradient>
      </Pressable>
      {items.slice(middle)}
    </View>
  );
}

type TabBarProps = BottomTabBarProps & Pick<TabBarPillProps, 'onPressCreate'>;

/** Tab bar flotante de FORGE. Las rutas con `href: null` (Perfil) no se muestran. */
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
          color: focused ? colors.fire : colors.textSecondary,
          size: iconSize.tile,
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
    <View pointerEvents="box-none" style={[styles.container, { bottom: insets.bottom + space.md }]}>
      <TabBarPill tabs={tabs} onPressCreate={onPressCreate} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  container: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
  },
  bar: {
    height: size.tabBar,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  tab: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  focused: { fontFamily: fonts.textSemibold },
  plus: {
    width: size.tabBarPlus,
    height: size.tabBarPlus,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
}));
