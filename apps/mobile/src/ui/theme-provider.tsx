import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { createMMKV, useMMKVString } from 'react-native-mmkv';

import { DEFAULT_SCHEME, getTheme, type ColorScheme, type Theme } from './theme';

/** Preferencias del teléfono que no dependen de la cuenta (tema). */
const settingsStorage = createMMKV({ id: 'forge-settings' });
const THEME_KEY = 'theme';

type NamedStyles<T> = { [K in keyof T]: ViewStyle | TextStyle | ImageStyle };

type ThemeContextValue = Theme & { setScheme: (scheme: ColorScheme) => void };

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isScheme(value: string | undefined): value is ColorScheme {
  return value === 'dark' || value === 'light';
}

/**
 * Tema claro u oscuro a elección del usuario (docs/16 §2.1). La elección se guarda en MMKV y se
 * aplica al instante en toda la app.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useMMKVString(THEME_KEY, settingsStorage);
  const scheme = isScheme(stored) ? stored : DEFAULT_SCHEME;

  const value = useMemo<ThemeContextValue>(
    () => ({ ...getTheme(scheme), setScheme: (next) => setStored(next) }),
    [scheme, setStored],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Tema activo: `colors`, `gradients`, `scheme` y `setScheme`. */
export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme se usa dentro de <ThemeProvider>.');
  return value;
}

/**
 * Estilos que dependen del tema. Uso:
 * `const useStyles = makeStyles((t) => ({ card: { backgroundColor: t.colors.surface } }));`
 */
export function makeStyles<T extends NamedStyles<T>>(factory: (theme: Theme) => T) {
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(factory(theme)), [theme]);
  };
}
