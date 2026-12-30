import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider as NavigationThemeProvider,
  Stack,
  type Theme as NavigationTheme,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { LucideProvider } from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { Appearance } from 'react-native';

import { useLiveSurface } from '@/lib/live';
import { usePushNotifications } from '@/lib/push';
import { queryClient, useQueryLifecycle } from '@/lib/query';
import { useReminderSync } from '@/lib/reminders';
import { useRestNotification } from '@/lib/rest-notification';
import { useRunSync } from '@/lib/run';
import { recoverRun } from '@/lib/run-tracking';
import { useSession, useSessionRecovery } from '@/lib/session';
import { useWorkoutSync } from '@/lib/workout-sync';
import { iconSize, iconStroke, radius } from '@/ui/theme';
import { ThemeProvider, useTheme } from '@/ui/theme-provider';
import { DialogHost } from '@/ui/dialog';
import { IgniteHost } from '@/ui/ignite';

// El splash queda visible hasta que cargan las fuentes, así no se ve texto con la fuente del sistema.
void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 200 });

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {/* En el Figma el trazo de los íconos no cambia con el tamaño (docs/16 §5). */}
        <LucideProvider size={iconSize.button} strokeWidth={iconStroke.regular} absoluteStrokeWidth>
          <RootStack />
        </LucideProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function RootStack() {
  const { colors, scheme } = useTheme();
  const navigationTheme = useMemo<NavigationTheme>(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.fire,
        background: colors.bg,
        card: colors.bg,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [colors, scheme]);

  // Fondo nativo detrás de las pantallas (se ve en transiciones y al abrir el teclado) y tema de lo
  // que dibuja el sistema: alertas y, en iPhone, el teclado y la hoja de compartir.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.bg);
    Appearance.setColorScheme(scheme);
  }, [colors.bg, scheme]);

  const [fontsLoaded, fontError] = useFonts({
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
    Geist_700Bold,
  });
  const status = useSession((state) => state.status);
  const onboarded = useSession((state) => state.onboarded);
  const restore = useSession((state) => state.restore);
  const isSignedIn = status === 'signedIn';
  // El splash tapa también la lectura de la sesión guardada, así no parpadea la bienvenida.
  const ready = (fontsLoaded || fontError !== null) && status !== 'loading';

  useEffect(() => {
    void restore();
  }, [restore]);

  useWorkoutSync();
  useRunSync(recoverRun);
  useSessionRecovery();
  useQueryLifecycle();
  useRestNotification(ready && isSignedIn && onboarded);
  usePushNotifications(ready && isSignedIn && onboarded);
  useLiveSurface(ready && isSignedIn && onboarded);
  useReminderSync(ready && isSignedIn && onboarded);

  useEffect(() => {
    if (fontError) console.error('No se pudieron cargar las fuentes', fontError);
    if (ready) void SplashScreen.hideAsync();
  }, [ready, fontError]);

  if (!ready) return null;

  // A dónde lleva el guard cuando la pantalla actual deja de estar permitida. Sin esto, Expo Router
  // elige la primera ruta libre por orden alfabético, que en desarrollo es el catálogo `dev/ui`.
  const home = !isSignedIn ? '/bienvenida' : !onboarded ? '/onboarding' : '/';

  return (
    <NavigationThemeProvider value={navigationTheme}>
      {/* La barra de estado acompaña al tema: clara sobre el oscuro, oscura sobre el claro. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          // En Android, la misma transición que en iPhone: la pantalla anterior acompaña detrás.
          animation: 'ios_from_right',
        }}
      >
        {/* Guard de rutas (T-07): sin sesión → (auth); con sesión y sin onboarding → onboarding. */}
        <Stack.Protected guard={isSignedIn && !onboarded} redirectTo={home}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={isSignedIn && onboarded} redirectTo={home}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="buscar" />
          <Stack.Screen name="publicacion/[id]" />
          <Stack.Screen
            name="publicacion/editar/[id]"
            options={{ animation: 'slide_from_bottom' }}
          />
          <Stack.Screen name="publicar" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="perfil/index" />
          <Stack.Screen name="perfil/[id]/index" />
          <Stack.Screen name="perfil/[id]/seguidores" />
          <Stack.Screen name="perfil/[id]/siguiendo" />
          <Stack.Screen name="notificaciones" />
          <Stack.Screen name="ajustes/index" />
          <Stack.Screen name="ajustes/perfil" />
          <Stack.Screen name="ajustes/gym" />
          <Stack.Screen name="ajustes/notificaciones" />
          <Stack.Screen
            name="entreno"
            options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
          />
          <Stack.Screen
            name="ejercicios"
            options={{
              presentation: 'formSheet',
              sheetAllowedDetents: [0.92],
              sheetGrabberVisible: true,
              sheetCornerRadius: radius.sheet,
              contentStyle: { backgroundColor: colors.surface },
            }}
          />
          <Stack.Screen name="correr" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="carrera" options={{ gestureEnabled: false }} />
          <Stack.Screen name="carreras" />
          <Stack.Screen name="resumen" options={{ gestureEnabled: false }} />
          <Stack.Screen name="compartir/[id]" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="comida/index" />
          <Stack.Screen name="comida/ajustes" />
          <Stack.Screen name="comida/actividad" />
          <Stack.Screen name="comida/alimento" />
          <Stack.Screen name="comida/ayuno" />
          <Stack.Screen name="comida/crear" />
          <Stack.Screen name="comida/meta" />
          <Stack.Screen name="comida/peso" />
          <Stack.Screen name="comida/progreso" />
          <Stack.Screen name="comida/receta" />
          <Stack.Screen name="comida/agregar" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="rutinas/index" />
          <Stack.Screen name="rutinas/[id]" />
          <Stack.Screen name="rutinas/editar" />
          <Stack.Screen
            name="nuevo"
            options={{
              presentation: 'transparentModal',
              // El menú se anima solo, desde el botón.
              animation: 'none',
              contentStyle: { backgroundColor: 'transparent' },
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn} redirectTo={home}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        {/* Catálogo del design system: solo en desarrollo (docs/12 · T-04). */}
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev/ui" />
        </Stack.Protected>
      </Stack>
      <IgniteHost />
      <DialogHost />
    </NavigationThemeProvider>
  );
}
