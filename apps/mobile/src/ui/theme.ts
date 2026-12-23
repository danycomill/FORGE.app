/**
 * Tokens del design system (docs/16-design-system.md). Dos paletas con los mismos nombres:
 * - `dark`: página "FORGE · App" del Figma (medida sobre capturas; §2).
 * - `light`: página "FORGE v2 · Light (iOS)"; acento, ámbar, verde, azul y fondo salen de la
 *   cabecera "Sistema visual" del Figma, el resto sigue los grises de sistema de iOS (§2.1).
 * Ningún componente usa un hex suelto: todo sale de acá, a través de `useTheme()`.
 */

export type ColorScheme = 'dark' | 'light';

const dark = {
  bg: '#0D0C0A',
  surface: '#171614',
  surfaceRaised: '#1F1D1A',
  track: '#2B2723',
  cellEmpty: '#231F1C',
  border: 'rgba(255,255,255,0.07)',
  text: '#F4F1EC',
  textSecondary: '#9C958D',
  textTertiary: '#6B655E',
  ember: '#A9360C',
  fire: '#FF4D1A',
  flame: '#FD822B',
  amber: '#FFB23E',
  glow: '#FCCA79',
  hotSurface: '#2A1610',
  hotSurfaceStrong: '#331A14',
  hotBorder: 'rgba(255,122,26,0.2)',
  amberSurface: '#2C1A0B',
  onAmber: '#FFB23E',
  ice: '#8FC3DC',
  iceSurface: '#18222B',
  onIce: '#D3EAF5',
  live: '#3DDC84',
  liveSurface: '#0F2A1C',
  danger: '#FF5A4F',
  gold: '#FFC53D',
  cream: '#F2EEE6',
  onCream: '#0D0C0A',
  segmentTrack: '#171614',
  chipSelected: '#F2EEE6',
  onChipSelected: '#0D0C0A',
  onAccent: '#0D0C0A',
  knob: '#FFF1D6',
  ringGlow: '#4E1F0F',
  podiumSilver: '#3A3734',
  podiumBronze: '#5A2A14',
  overlay: 'rgba(0,0,0,0.6)',
} as const;

export type ThemeColors = { readonly [K in keyof typeof dark]: string };

const light: ThemeColors = {
  bg: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  track: '#E5E5EA',
  cellEmpty: '#E5E5EA',
  border: 'rgba(60,60,67,0.12)',
  text: '#000000',
  textSecondary: '#6E6E73',
  textTertiary: '#AEAEB2',
  ember: '#FFB59C',
  fire: '#FF4F1F',
  flame: '#FF7A2E',
  amber: '#FF9F0A',
  glow: '#FFC56B',
  hotSurface: '#FFF0EA',
  hotSurfaceStrong: '#FFE2D6',
  hotBorder: 'rgba(255,79,31,0.25)',
  amberSurface: '#FFF3DC',
  // El ámbar claro no se lee como texto sobre blanco (contraste 1,9 a 1).
  onAmber: '#9A5B00',
  ice: '#0A84FF',
  iceSurface: '#E5F1FF',
  onIce: '#0A84FF',
  live: '#34C759',
  liveSurface: '#E6F8EB',
  danger: '#FF3B30',
  gold: '#E0A100',
  cream: '#FFFFFF',
  onCream: '#000000',
  // Medidos en las pantallas 08 y 10 de la página clara: pista gris y chip elegido en brasa.
  segmentTrack: '#E5E5EA',
  chipSelected: '#FF4F1F',
  onChipSelected: '#FFFFFF',
  onAccent: '#FFFFFF',
  knob: '#FF4F1F',
  ringGlow: '#FFD9CA',
  podiumSilver: '#D1D1D6',
  podiumBronze: '#F2C6AE',
  overlay: 'rgba(0,0,0,0.35)',
};

export const palettes: Record<ColorScheme, ThemeColors> = { dark, light };

type Stops = readonly [string, string, ...string[]];

export type ThemeGradients = {
  primary: Stops;
  /** A lo largo del arco, del comienzo del nivel al siguiente. */
  ring: readonly [string, string, string, string, string];
  /** 5 niveles del mapa de calor, de "sin actividad" a "máxima intensidad". */
  heat: readonly [string, string, string, string, string];
  /** Tile destacado del muro de récords, de arriba hacia abajo. */
  hotTile: Stops;
  podiumGold: Stops;
  podiumBronze: Stops;
  /** Fondos del avatar sin foto: el nombre decide cuál le toca a cada persona. */
  avatars: readonly Stops[];
};

const avatars: readonly Stops[] = [
  ['#E8CDB9', '#BC8F70'],
  ['#C9DAE3', '#73879A'],
  ['#D3E4C9', '#768F63'],
  ['#F7CCB5', '#B8694D'],
  ['#E9E3D5', '#8F8876'],
  ['#EDE0A8', '#937D4B'],
];

export const gradientSets: Record<ColorScheme, ThemeGradients> = {
  dark: {
    primary: ['#FFB23E', '#FF4D1A'],
    ring: ['#A9360C', '#FF4D1A', '#FD822B', '#FFB23E', '#FCCA79'],
    heat: ['#231F1C', '#5C2311', '#A9360C', '#FF4D1A', '#FFB23E'],
    hotTile: ['#38160A', '#1B1411'],
    podiumGold: ['#FFB23E', '#FF4D1A'],
    podiumBronze: ['#5A2A14', '#3B1D10'],
    avatars,
  },
  light: {
    primary: ['#FF7A2E', '#FF4F1F'],
    ring: ['#FFB59C', '#FF4F1F', '#FF7A2E', '#FF9F0A', '#FFC56B'],
    heat: ['#E5E5EA', '#FFC9B5', '#FF9A73', '#FF6A3D', '#FF4F1F'],
    hotTile: ['#FFE2D6', '#FFFFFF'],
    podiumGold: ['#FF9F0A', '#FF4F1F'],
    podiumBronze: ['#F2C6AE', '#E7A986'],
    avatars,
  },
};

/**
 * La tarjeta para historias (T-26), medida del Figma 09. Sale de la app como imagen, así que sus
 * colores son los mismos en los dos temas.
 */
export const shareColors = {
  /** De arriba hacia abajo. El naranja más vivo cae un poco antes de la mitad. */
  heat: { colors: ['#FF682F', '#E8360E', '#531705'], locations: [0, 0.45, 1] },
  /** El fondo de la plantilla Recibo: los mismos naranjas, prendidos desde abajo. */
  embers: { colors: ['#0D0C0A', '#531705', '#E8360E'], locations: [0.3, 0.75, 1] },
  /** El brillo alrededor de la vista previa. */
  glow: 'rgba(255,77,26,0.35)',
  fire: '#FF4D1A',
  ink: '#0D0C0A',
  inkSoft: '#6B655E',
  receipt: 'rgba(13,12,10,0.85)',
  onReceipt: '#F4F1EC',
  onReceiptSoft: '#9C958D',
  line: 'rgba(255,255,255,0.2)',
  amber: '#FFB23E',
  cream: '#FFF1D6',
  creamSoft: 'rgba(255,241,214,0.77)',
  paper: '#F2EEE6',
} as const;

export const fonts = {
  displayBlack: 'Unbounded_900Black',
  display: 'Unbounded_800ExtraBold',
  displayBold: 'Unbounded_700Bold',
  text: 'Geist_400Regular',
  textMedium: 'Geist_500Medium',
  textSemibold: 'Geist_600SemiBold',
  textBold: 'Geist_700Bold',
} as const;

export const type = {
  hero: { fontFamily: fonts.displayBlack, fontSize: 84, lineHeight: 88, letterSpacing: -2 },
  timer: { fontFamily: fonts.display, fontSize: 60, lineHeight: 64, letterSpacing: -1 },
  stat: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34 },
  titleSm: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 24 },
  logo: { fontFamily: fonts.displayBlack, fontSize: 24, lineHeight: 28, letterSpacing: 1 },
  name: { fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 26 },
  record: { fontFamily: fonts.displayBlack, fontSize: 24, lineHeight: 28 },
  counter: { fontFamily: fonts.displayBold, fontSize: 18, lineHeight: 22 },
  cardTitle: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 22 },
  sectionTitle: { fontFamily: fonts.textSemibold, fontSize: 15, lineHeight: 20 },
  rowTitle: { fontFamily: fonts.textSemibold, fontSize: 14, lineHeight: 20 },
  body: { fontFamily: fonts.text, fontSize: 15, lineHeight: 21 },
  bodySm: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.textMedium, fontSize: 12, lineHeight: 16 },
  label: {
    fontFamily: fonts.textSemibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
  },
  button: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 22 },
  tab: { fontFamily: fonts.textMedium, fontSize: 11, lineHeight: 14 },
  number: {
    fontFamily: fonts.textSemibold,
    fontSize: 16,
    lineHeight: 22,
    fontVariant: ['tabular-nums' as const],
  },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { cell: 8, input: 10, day: 12, card: 20, sheet: 28, pill: 999 } as const;

/** Medidas de docs/16-design-system.md §4 y §5. */
export const size = {
  cta: 60,
  iconButton: 44,
  /** Botón redondo con su nombre abajo (pantalla 09). */
  round: 58,
  avatarHeader: 46,
  avatarProfile: 84,
  tabBar: 66,
  tabBarPlus: 56,
  icon: 24,
  iconSm: 16,
  iconStroke: 1.75,
  dayCell: 38,
  yearCell: 10.4,
  ring: 232,
  ringStroke: 12,
} as const;

export type Theme = {
  scheme: ColorScheme;
  colors: ThemeColors;
  gradients: ThemeGradients;
};

export function getTheme(scheme: ColorScheme): Theme {
  return { scheme, colors: palettes[scheme], gradients: gradientSets[scheme] };
}

/** Tema por defecto si el usuario nunca eligió (docs/16 §2.1). */
export const DEFAULT_SCHEME: ColorScheme = 'dark';
