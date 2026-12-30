import type { ConfigContext, ExpoConfig } from 'expo/config';

type AppEnv = 'development' | 'preview' | 'production';

const APP_ENVS: readonly string[] = ['development', 'preview', 'production'];

/** Identificador decidido en docs/10-antes-de-arrancar.md §2.4. No se puede cambiar una vez publicada. */
const APP_ID = 'com.forgeapp.forge';

/** `colors.bg` de src/ui/theme.ts: fondo nativo, splash e ícono adaptable. */
const BG = '#0E0F12';

/**
 * Cada entorno es una app aparte en el teléfono, así el dev build, el preview y la versión de
 * la tienda conviven. El entorno sale de `APP_ENV`: lo define cada perfil de eas.json y en local
 * vale `development`.
 */
const VARIANTS: Record<AppEnv, { name: string; idSuffix: string }> = {
  development: { name: 'FORGE Dev', idSuffix: '.dev' },
  preview: { name: 'FORGE Preview', idSuffix: '.preview' },
  production: { name: 'FORGE', idSuffix: '' },
};

/**
 * Si `API_URL` no viene definida (en local, por `.env`; en EAS, por eas.json), se usa esta.
 * `preview` y `production` hablan con la API publicada en Railway (README, "Deploy").
 */
const DEFAULT_API_URL: Record<AppEnv, string> = {
  development: 'http://localhost:3000',
  preview: 'https://forge-api-production-8292236f.up.railway.app',
  production: 'https://forge-api-production-8292236f.up.railway.app',
};

function readAppEnv(): AppEnv {
  const value = process.env.APP_ENV ?? 'development';
  if (!APP_ENVS.includes(value)) {
    throw new Error(`APP_ENV inválido: "${value}". Usa development, preview o production.`);
  }
  return value as AppEnv;
}

function readApiUrl(appEnv: AppEnv): string {
  const value = process.env.API_URL || DEFAULT_API_URL[appEnv];
  if (!URL.canParse(value)) {
    throw new Error(
      `API_URL inválida: "${value}". Tiene que ser una URL completa, con http(s)://.`,
    );
  }
  return value.replace(/\/+$/, '');
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const appEnv = readAppEnv();
  const variant = VARIANTS[appEnv];
  const appId = `${APP_ID}${variant.idSuffix}`;

  return {
    ...config,
    // Proyecto de EAS en la organización de Expo del equipo, así los dos pueden hacer builds.
    owner: 'forgenewapp',
    name: variant.name,
    slug: 'forge',
    scheme: 'forge',
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    userInterfaceStyle: 'dark',
    backgroundColor: BG,
    ios: {
      bundleIdentifier: appId,
      supportsTablet: false,
    },
    android: {
      package: appId,
      adaptiveIcon: {
        foregroundImage: './assets/images/adaptive-icon.png',
        monochromeImage: './assets/images/adaptive-icon-monochrome.png',
        backgroundColor: BG,
      },
      predictiveBackGestureEnabled: false,
      // Aviso del fin del descanso (T-11): sin alarmas exactas Android lo puede atrasar un minuto.
      // Desde Android 14 no viene dado: la app lo pide la primera vez que hace falta.
      permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
      // La agrega expo-media-library y sirve para leer fotos: la app solo guarda la suya.
      blockedPermissions: ['android.permission.READ_MEDIA_VISUAL_USER_SELECTED'],
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          image: './assets/images/splash-icon.png',
          imageWidth: 120,
          backgroundColor: BG,
        },
      ],
      // Mapa de Territorio (T-30).
      '@maplibre/maplibre-react-native',
      // Check-in (T-10) y grabar una carrera (T-29). La carrera sigue con la pantalla apagada: en Android
      // con una notificación fija, sin pedir la ubicación "todo el tiempo".
      [
        'expo-location',
        {
          locationWhenInUsePermission:
            'FORGE usa tu ubicación para verificar que entrenas en tu gym, mostrarte gyms cerca y medir tus carreras. Tu recorrido exacto se queda en el teléfono.',
          locationAlwaysAndWhenInUsePermission: false,
          locationAlwaysPermission: false,
          isIosBackgroundLocationEnabled: true,
          isAndroidBackgroundLocationEnabled: false,
          isAndroidForegroundServiceEnabled: true,
          locationFullAccuracyPermission: false,
          motionUsagePermission: false,
        },
      ],
      // Guardar la historia del entreno (T-26). Sin `granularPermissions: []` pide leer las fotos,
      // los videos y la música, y Google Play lo restringe.
      [
        'expo-media-library',
        {
          savePhotosPermission: 'FORGE guarda en tus fotos la imagen de tu entreno.',
          photosPermission: 'FORGE usa tus fotos solo para guardar la imagen de tu entreno.',
          granularPermissions: [],
        },
      ],
      // Elegir una foto (T-18): solo la galería, con el selector del sistema.
      [
        'expo-image-picker',
        {
          photosPermission:
            'FORGE usa solo las fotos que eliges para tu perfil y tus publicaciones.',
          cameraPermission: false,
          microphonePermission: false,
        },
      ],
      // Isla dinámica y pantalla bloqueada del iPhone (src/lib/live). En Android lo hace modules/forge-live.
      ['expo-widgets', { widgets: [] }],
      // Ícono chico en blanco y color `fire` de src/ui/theme.ts.
      ['expo-notifications', { icon: './assets/images/notification-icon.png', color: '#FF4D1A' }],
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      appEnv,
      apiUrl: readApiUrl(appEnv),
      // Proyecto @forgenewapp/forge en expo.dev.
      eas: { projectId: '00689ccd-18cb-4bb4-80b0-5026fca1d532' },
    },
  };
};
