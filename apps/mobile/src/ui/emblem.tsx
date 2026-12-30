import {
  Bell,
  Camera,
  ClipboardList,
  CloudOff,
  Dumbbell,
  MapPin,
  Medal,
  Search,
  Settings,
  Shield,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';

import { iconStroke, radius, type ThemeColors } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type Look = { icon: LucideIcon; ink: keyof ThemeColors; paper: keyof ThemeColors };

const looks = {
  /** Algo se cortó: un error. */
  broken: { icon: CloudOff, ink: 'textSecondary', paper: 'control' },
  chain: { icon: Users, ink: 'ice', paper: 'iceSurface' },
  camera: { icon: Camera, ink: 'text', paper: 'control' },
  bell: { icon: Bell, ink: 'fire', paper: 'hotSurface' },
  cup: { icon: Trophy, ink: 'amber', paper: 'hotSurface' },
  gear: { icon: Settings, ink: 'text', paper: 'control' },
  shield: { icon: Shield, ink: 'ice', paper: 'iceSurface' },
  pin: { icon: MapPin, ink: 'live', paper: 'liveSurface' },
  lens: { icon: Search, ink: 'text', paper: 'control' },
  medal: { icon: Medal, ink: 'fire', paper: 'hotSurface' },
  plan: { icon: ClipboardList, ink: 'fire', paper: 'hotSurface' },
  anvil: { icon: Dumbbell, ink: 'fire', paper: 'hotSurface' },
} satisfies Record<string, Look>;

export type EmblemName = keyof typeof looks;

/** Un ícono en su círculo de color. Es dibujo: lo que quiere decir va siempre escrito al lado. */
export function Emblem({ name, size = 48 }: { name: EmblemName; size?: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { icon: Icon, ink, paper }: Look = looks[name];
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.circle, { width: size, height: size, backgroundColor: colors[paper] }]}
    >
      <Icon color={colors[ink]} size={size * 0.42} strokeWidth={iconStroke.regular} />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  circle: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
}));
