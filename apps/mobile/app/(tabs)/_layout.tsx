import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Flame, Map, Trophy, Users } from 'lucide-react-native';

import { LiveIsland } from '@/features/live/live-island';
import { TabBar, tabIcon } from '@/ui/tab-bar';
import { useTheme } from '@/ui/theme-provider';

/** Tabs del MVP (docs/10-antes-de-arrancar.md §2.1): Forja · Ligas · (+) · Territorio · Social.
 * La ruta sigue siendo `arena`: los duelos (T-22) van a vivir en la misma tab. */
export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => (
        <TabBar {...props} above={<LiveIsland />} onPressCreate={() => router.push('/nuevo')} />
      )}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      <Tabs.Screen name="index" options={{ title: 'Forja', tabBarIcon: tabIcon(Flame) }} />
      <Tabs.Screen name="ligas" options={{ title: 'Ligas', tabBarIcon: tabIcon(Trophy) }} />
      <Tabs.Screen name="arena" options={{ title: 'Territorio', tabBarIcon: tabIcon(Map) }} />
      <Tabs.Screen name="social" options={{ title: 'Social', tabBarIcon: tabIcon(Users) }} />
      {/* Perfil no es una tab: se abre desde el avatar de Forja como pantalla del stack raíz
          (app/perfil). Una tab oculta con `href: null` no se puede abrir con router.push. */}
    </Tabs>
  );
}
