import { LinearGradient } from 'expo-linear-gradient';
import type { BottomTabBarProps, TabsScreenOptions } from 'expo-router/js-tabs';
import { Plus, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from './text';
import { radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type TabBarProps = BottomTabBarProps & {
  /** El "+" central no es una tab: abre Empezar entreno · Empezar rutina · Retar a alguien. */
  onPressCreate: () => void;
};

/** Ícono Lucide para `tabBarIcon`: `fire` si la tab está activa, `textSecondary` si no. */
export function tabIcon(Icon: LucideIcon): TabsScreenOptions['tabBarIcon'] {
  return function TabIcon({ focused }) {
    const { colors } = useTheme();
    return (
      <Icon
        color={focused ? colors.fire : colors.textSecondary}
        size={size.icon}
        strokeWidth={size.iconStroke}
      />
    );
  };
}

/**
 * Tab bar flotante de FORGE: pastilla `surfaceRaised` con las tabs a los costados y el "+" con
 * degradé en el centro. Las rutas con `href: null` (Perfil) no se muestran.
 */
export function TabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  onPressCreate,
}: TabBarProps) {
  const { colors, gradients } = useTheme();
  const styles = useStyles();
  const focusedKey = state.routes[state.index]?.key;
  const routes = state.routes.filter((route) => descriptors[route.key]?.options.hidden !== true);
  const middle = Math.ceil(routes.length / 2);

  const tabs = routes.map((route) => {
    const options = descriptors[route.key]?.options;
    const focused = route.key === focusedKey;
    const label = options?.title ?? route.name;

    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };
    const onLongPress = () => {
      emitter.emit({ type: 'tabLongPress', target: route.key });
    };

    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
        testID={options?.tabBarButtonTestID}
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.tab}
      >
        {options?.tabBarIcon?.({
          focused,
          color: focused ? colors.fire : colors.textSecondary,
          size: size.icon,
        })}
        <Text
          variant="tab"
          tone={focused ? 'primary' : 'secondary'}
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          {label}
        </Text>
      </Pressable>
    );
  });

  return (
    <View pointerEvents="box-none" style={[styles.container, { bottom: insets.bottom + space.md }]}>
      <View accessibilityRole="tablist" style={styles.bar}>
        {tabs.slice(0, middle)}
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
            <Plus color={colors.onAccent} size={size.icon} strokeWidth={2.25} />
          </LinearGradient>
        </Pressable>
        {tabs.slice(middle)}
      </View>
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
    gap: space.xs,
  },
  plus: {
    width: size.tabBarPlus,
    height: size.tabBarPlus,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
}));
