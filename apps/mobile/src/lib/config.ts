import Constants from 'expo-constants';

export type AppConfig = {
  /** `development`, `preview` o `production`: sale de `APP_ENV` (ver app.config.ts). */
  appEnv: string;
  /** URL base de la API, sin `/` al final. */
  apiUrl: string;
};

function readConfig(extra: unknown): AppConfig {
  if (typeof extra === 'object' && extra !== null && 'apiUrl' in extra && 'appEnv' in extra) {
    const { apiUrl, appEnv } = extra;
    if (typeof apiUrl === 'string' && typeof appEnv === 'string') return { apiUrl, appEnv };
  }
  throw new Error('Faltan apiUrl o appEnv en `extra` de app.config.ts.');
}

/** Configuración por entorno que app.config.ts deja en `extra`. */
export const config = readConfig(Constants.expoConfig?.extra);

export const privacyUrl = `${config.apiUrl}/privacidad`;
