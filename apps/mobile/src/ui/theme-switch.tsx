import { SegmentedControl } from './segmented-control';
import type { ColorScheme } from './theme';
import { useTheme } from './theme-provider';

const OPTIONS = [
  { value: 'dark', label: 'Oscuro' },
  { value: 'light', label: 'Claro' },
] as const satisfies readonly { value: ColorScheme; label: string }[];

/** Selector de tema para Ajustes: el cambio se aplica al instante y queda guardado. */
export function ThemeSwitch() {
  const { scheme, setScheme } = useTheme();
  return <SegmentedControl options={OPTIONS} value={scheme} onChange={setScheme} />;
}
