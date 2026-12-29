/**
 * Tokens del design system (docs/16-design-system.md). Dos paletas con los mismos nombres:
 * - `dark`: página "FORGE · App" del Figma (§2).
 * - `light`: página "FORGE v2 · Light (iOS)" (§2.1).
 * Ningún componente usa un hex suelto: todo sale de acá, a través de `useTheme()`.
 */

export type ColorScheme = 'dark' | 'light';

const dark = {
  bg: '#0E0D0B',
  surface: '#171614',
  surfaceRaised: '#1E1D1A',
  /** Botones redondos y barra de descanso, sobre el fondo de la pantalla. */
  control: '#231F1C',
  track: '#2C2924',
  /** Celdas vacías y campos adentro de una tarjeta. */
  cellEmpty: '#231F1C',
  border: 'rgba(255,255,255,0.11)',
  text: '#F4F1EC',
  textSecondary: '#9C958D',
  textTertiary: '#6B655E',
  ember: '#A8370E',
  fire: '#FF4D1A',
  flame: '#FD822B',
  amber: '#FFB23E',
  /** El ámbar como texto o ícono: en claro es brasa, porque el ámbar no se lee sobre blanco. */
  amberText: '#FFB23E',
  glow: '#FCCA79',
  hotSurface: '#221712',
  hotSurfaceStrong: '#331A14',
  hotBorder: 'rgba(255,122,26,0.2)',
  onHot: '#D6BDAB',
  amberSurface: '#2A1A0D',
  onAmber: '#FFB23E',
  ghostText: '#FBE0BB',
  ice: '#8FC3DC',
  iceSurface: '#15232D',
  onIce: '#D3EAF5',
  live: '#3DDC84',
  /** El verde como texto: en claro es más oscuro, para que se lea. */
  liveText: '#3DDC84',
  liveSurface: '#13301E',
  onLive: '#CAF8DA',
  danger: '#FF5A4F',
  gold: '#FFB23E',
  onGold: '#0E0D0B',
  cream: '#F4F1EC',
  onCream: '#0E0D0B',
  /** Iniciales sobre el degradé de un avatar. */
  onAvatar: 'rgba(0,0,0,0.8)',
  segmentTrack: '#171614',
  onChip: '#9C958D',
  chipSelected: '#F4F1EC',
  onChipSelected: '#0E0D0B',
  onAccent: '#0E0D0B',
  knob: '#FFF1D6',
  ringGlow: '#4E1F0F',
  duelMine: '#F4F1EC',
  duelRival: '#CAD6DF',
  duelRivalBar: '#394A54',
  duelBet: '#110D0A',
  overlay: 'rgba(0,0,0,0.6)',
  /** La chispa del anillo del logo. */
  logoDot: '#FFF1D6',
} as const;

export type ThemeColors = { readonly [K in keyof typeof dark]: string };

const light: ThemeColors = {
  bg: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  control: '#FFFFFF',
  track: '#E5E5EA',
  cellEmpty: '#EFEFF4',
  border: 'rgba(60,60,67,0.12)',
  text: '#000000',
  textSecondary: '#6E6E73',
  textTertiary: '#8E8E93',
  ember: '#DB3D12',
  fire: '#FF4F1F',
  flame: '#FF7112',
  amber: '#FF9F0A',
  amberText: '#FF4F1F',
  glow: '#FF9F0A',
  hotSurface: '#FFF0E9',
  hotSurfaceStrong: '#FFE2D6',
  hotBorder: 'rgba(255,79,31,0.35)',
  onHot: '#A8330F',
  amberSurface: '#FFF2CC',
  onAmber: '#8A6100',
  ghostText: '#8A6100',
  ice: '#0A84FF',
  iceSurface: '#E6F2FF',
  onIce: '#0A66C2',
  live: '#34C759',
  liveText: '#1E7B34',
  liveSurface: '#E6F8EB',
  onLive: '#1E7B34',
  danger: '#FF3B30',
  gold: '#E0A100',
  onGold: '#000000',
  cream: '#FFFFFF',
  onCream: '#000000',
  onAvatar: 'rgba(0,0,0,0.8)',
  segmentTrack: '#E5E5EA',
  onChip: '#000000',
  chipSelected: '#FF4F1F',
  onChipSelected: '#FFFFFF',
  onAccent: '#FFFFFF',
  knob: '#FF4F1F',
  ringGlow: '#FFD9CA',
  duelMine: '#FF4F1F',
  duelRival: '#0A84FF',
  duelRivalBar: '#0A84FF',
  duelBet: '#FFF0E9',
  overlay: 'rgba(0,0,0,0.35)',
  logoDot: '#0E0D0C',
};

export const palettes: Record<ColorScheme, ThemeColors> = { dark, light };

type Stops = readonly [string, string, ...string[]];

export type ThemeGradients = {
  primary: Stops;
  /** A lo largo del arco, del comienzo del nivel al siguiente. */
  ring: readonly [string, string, string, string, string];
  /** 5 niveles del mapa de calor, de "sin actividad" a "máxima intensidad". */
  heat: readonly [string, string, string, string, string];
  /** Tile destacado del muro de récords, de arriba hacia abajo, y el banner de la temporada. */
  hotTile: Stops;
  /** Fondo de la tarjeta de duelo, de arriba hacia abajo. */
  duel: Stops;
  /** Bloques del podio, de arriba hacia abajo. */
  podiumGold: Stops;
  podiumSilver: Stops;
  podiumBronze: Stops;
  /** De nada al fondo de la pantalla: la lista se apaga detrás de lo que queda fijo abajo. */
  fade: Stops;
  /** Fondos del avatar sin foto: el nombre decide cuál le toca a cada persona. */
  avatars: readonly Stops[];
};

const avatars: readonly Stops[] = [
  ['#E7D1B6', '#B98E6C'],
  ['#C8D5DC', '#7D97AA'],
  ['#D0DFC4', '#85A271'],
  ['#F1C4AF', '#D27451'],
  ['#E2DCCF', '#A39C88'],
  ['#F5E1B2', '#CAA652'],
];

export const gradientSets: Record<ColorScheme, ThemeGradients> = {
  dark: {
    primary: ['#FFB23E', '#FF4D1A'],
    ring: ['#A8370E', '#FF4D1A', '#FD822B', '#FFB23E', '#FCCA79'],
    heat: ['#231F1C', '#582512', '#A8370E', '#FF4D1A', '#FFB23E'],
    hotTile: ['#38160A', '#1B1411'],
    duel: ['#25140B', '#13110F'],
    podiumGold: ['#FFB23E', '#FF4D1A'],
    podiumSilver: ['#37342F', '#25221D'],
    podiumBronze: ['#572A13', '#2F1B10'],
    fade: ['rgba(14,13,11,0)', '#0E0D0B'],
    avatars,
  },
  light: {
    primary: ['#FF783C', '#FF3D14'],
    ring: ['#DB3D12', '#FF4F1F', '#FF7112', '#FF8F0C', '#FF9F0A'],
    heat: ['#E5E5EA', '#FFC9B5', '#FF9A73', '#FF6A3D', '#FF4F1F'],
    hotTile: ['#FFE2D6', '#FFFFFF'],
    duel: ['#FFE9DF', '#FFFFFF'],
    podiumGold: ['#FF9F0A', '#FF4F1F'],
    podiumSilver: ['#DCDCE1', '#C9C9CE'],
    podiumBronze: ['#F2C6AE', '#E7A986'],
    fade: ['rgba(242,242,247,0)', '#F2F2F7'],
    avatars,
  },
};

/** El anillo del logo: los mismos colores en los dos temas. */
export const logoColors = {
  ember: '#8A250C',
  fire: '#FF4D1A',
  amber: '#FFB23E',
  dot: '#FFF1D6',
} as const;

/** Un color por persona en el mapa de Territorio. El tuyo es siempre `fire`: acá no hay naranjas. */
export const territoryColors = [
  '#2F80ED',
  '#8E44EC',
  '#12A594',
  '#E5397F',
  '#5B8C00',
  '#0091C2',
  '#B8860B',
  '#6B6FD6',
] as const;

/**
 * La tarjeta para historias (T-26), medida del Figma 09. Sale de la app como imagen, así que sus
 * colores son los mismos en los dos temas.
 */
export const shareColors = {
  /** De arriba hacia abajo. El naranja más vivo cae un poco antes de la mitad. */
  heat: { colors: ['#FF682F', '#E8360E', '#531705'], locations: [0, 0.45, 1] },
  /** El fondo de la plantilla Recibo: los mismos naranjas, prendidos desde abajo. */
  embers: { colors: ['#0E0D0B', '#531705', '#E8360E'], locations: [0.3, 0.75, 1] },
  /** El brillo alrededor de la vista previa. */
  glow: 'rgba(255,77,26,0.35)',
  fire: '#FF4D1A',
  ink: '#0E0D0B',
  inkSoft: '#6B655E',
  receipt: 'rgba(14,13,11,0.85)',
  onReceipt: '#F4F1EC',
  onReceiptSoft: '#9C958D',
  line: 'rgba(255,255,255,0.2)',
  amber: '#FFB23E',
  cream: '#FFF1D6',
  creamSoft: 'rgba(255,241,214,0.77)',
  paper: '#F4F1EC',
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
  /** "FORGE" en la bienvenida. */
  timer: { fontFamily: fonts.display, fontSize: 64, lineHeight: 68 },
  stat: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 24 },
  score: { fontFamily: fonts.display, fontSize: 26, lineHeight: 30 },
  place: { fontFamily: fonts.displayBlack, fontSize: 32, lineHeight: 36 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34 },
  titleSm: { fontFamily: fonts.displayBold, fontSize: 20, lineHeight: 24 },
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
  /** "RACHA" dentro del anillo: el rótulo de siempre, con las letras más separadas. */
  eyebrow: {
    fontFamily: fonts.textSemibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 2.4,
    textTransform: 'uppercase' as const,
  },
  button: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 22 },
  tab: { fontFamily: fonts.textMedium, fontSize: 10.5, lineHeight: 14 },
  number: { fontFamily: fonts.displayBold, fontSize: 15, lineHeight: 20 },
  value: { fontFamily: fonts.display, fontSize: 13, lineHeight: 18 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

/** Radios medidos en el Figma (docs/16 §4). */
export const radius = {
  /** Celdas del calendario del perfil. */
  yearCell: 2.5,
  /** Las esquinas de abajo de los bloques del podio. */
  podiumFoot: 5,
  /** Etiquetas chicas y esqueletos. */
  cell: 8,
  /** Celdas de kg y reps, el ✓ y los campos de texto. */
  input: 10,
  /** Días de la semana. */
  day: 12,
  /** El cuadrado de un ícono y los avisos adentro de una tarjeta. */
  tile: 14,
  /** Filas del ranking. */
  row: 16,
  /** Tiles de números y bloques del podio. */
  stat: 18,
  /** Muro de récords y tu fila en el ranking. */
  record: 20,
  /** Tarjetas de una fila: amigos, un entreno, una rutina. */
  item: 22,
  card: 24,
  /** Hoja inferior y tarjeta de duelo. */
  sheet: 28,
  pill: 999,
} as const;

/** Medidas de docs/16-design-system.md §4 y §5. */
export const size = {
  cta: 60,
  iconButton: 42,
  /** El cuadrado de un ícono al comienzo de una tarjeta. */
  iconTile: 46,
  /** Botón redondo con su nombre abajo (pantalla 09). */
  round: 58,
  avatarHeader: 46,
  avatarProfile: 84,
  tabBar: 68,
  tabBarPlus: 56,
  restBar: 52,
  dayCell: 38,
  yearCell: 10.4,
  ring: 232,
  ringStroke: 12,
} as const;

/** Tamaño de cada ícono según dónde va, medido en el Figma. */
export const iconSize = {
  /** Pastillas, celdas de la semana y junto a un texto chico. */
  pill: 14,
  /** Avisos dentro de una tarjeta, ✓ de la serie y −/+. */
  inline: 16,
  /** Filas: la flecha del final, el cronómetro. */
  row: 18,
  button: 20,
  /** El cuadrado del comienzo de una tarjeta y las tabs. */
  tile: 22,
  /** Botones redondos con su nombre abajo. */
  round: 24,
  plus: 26,
  empty: 28,
} as const;

/** Grosor del trazo de los íconos en pt. No cambia con el tamaño: lo fija `app/_layout.tsx`. */
export const iconStroke = { regular: 2, bold: 2.75 } as const;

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
