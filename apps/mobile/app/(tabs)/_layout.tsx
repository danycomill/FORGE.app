import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Flame, Swords, Trophy, Users } from 'lucide-react-native';

import { TabBar, tabIcon } from '@/ui/tab-bar';
import { useTheme } from '@/ui/theme-provider';

/** Tabs del MVP (docs/10-antes-de-arrancar.md §2.1): Forja · Ligas · (+) · Arena · Social. */
export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} onPressCreate={() => router.push('/nuevo')} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Forja', tabBarIcon: tabIcon(Flame) }} />
      <Tabs.Screen name="ligas" options={{ title: 'Ligas', tabBarIcon: tabIcon(Trophy) }} />
      <Tabs.Screen name="arena" options={{ title: 'Arena', tabBarIcon: tabIcon(Swords) }} />
      <Tabs.Screen name="social" options={{ title: 'Social', tabBarIcon: tabIcon(Users) }} />
      {/* Perfil se abre desde el avatar de Forja: es una ruta de las tabs, pero sin botón propio. */}
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', href: null }} />
    </Tabs>
  );
}
