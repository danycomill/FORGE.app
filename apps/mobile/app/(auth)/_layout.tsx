import { Stack } from 'expo-router';

import { useTheme } from '@/ui/theme-provider';

// Al cerrar sesión, la bienvenida queda como base del stack de auth.
export const unstable_settings = { anchor: 'bienvenida' };

export default function AuthLayout() {
  const { colors } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
  );
}
