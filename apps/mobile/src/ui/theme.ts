/**
 * Tokens del design system (docs/16-design-system.md). La interfaz es acero: grises fríos y casi sin
 * cajas. El naranja es calor y solo aparece donde hay esfuerzo: la pieza, los días entrenados, los
 * récords y los botones que encienden algo. Ningún componente usa un valor suelto: todo sale de acá.
 */

export type ColorScheme = 'dark' | 'light';

const dark = {
  bg: '#0B0D11',
  /** Lo que flota sobre la pantalla: hojas, tu puesto, avisos. */
  surface: '#171B21',
  /** Botones callados y campos de texto. */
  control: '#232830',
  track: '#2F3640',
  /** Detrás del dibujo de un ejercicio. */
  paper: '#E3E7EC',
  /** Detrás de un objeto de acero: oscuro en los dos temas, para que brille. */
  anvil: '#12161B',
  /** Texto y filo sobre el escenario donde se mueve una figura: oscuro en los dos temas. */
  onStage: '#F4F6F8',
  onStageSoft: '#B4BBC5',
  stageEdge: 'rgba(214,228,255,0.16)',
  /** El acero de una barra. */
  steel: '#7D8794',
  /** La opción elegida de un selector. */
  thumb: '#444A54',
  border: 'rgba(214,228,255,0.11)',
  /** El filo de una placa: la luz le pega de arriba. */
  edge: 'rgba(214,228,255,0.16)',
  text: '#F4F6F8',
  textSecondary: '#A3AAB4',
  textTertiary: '#8A919B',
  /** Calor como relleno, siempre con `onHeat` encima. */
  heat: '#FF5A1F',
  onHeat: '#190700',
  /** Calor como texto o ícono. */
  fire: '#FF6B35',
  amber: '#FFB347',
  hotSurface: '#24130C',
  ice: '#8FC3DC',
  iceSurface: '#17262F',
  live: '#3DDC84',
  danger: '#FF6A60',
  dangerSurface: '#2C1412',
  /** El botón principal: lo contrario del fondo. */
  cream: '#F4F6F8',
  onCream: '#0B0D11',
  /** Iniciales sobre el fondo de un avatar. */
  onAvatar: 'rgba(0,0,0,0.8)',
  /** La barra de abajo deja adivinar lo que pasa por detrás. */
  bar: 'rgba(14,17,21,0.96)',
  overlay: 'rgba(0,0,0,0.62)',
  shadow: '#000000',
  /** La chispa del anillo del logo. */
  logoDot: '#FFF1D6',
  onSwitch: '#FFFFFF',
} as const;

export type ThemeColors = { readonly [K in keyof typeof dark]: string };

const light: ThemeColors = {
  bg: '#EDF0F3',
  surface: '#FFFFFF',
  control: '#DDE2E8',
  track: '#D5D9DF',
  paper: '#EAEDF1',
  anvil: '#1B2027',
  onStage: '#F4F6F8',
  onStageSoft: '#B4BBC5',
  stageEdge: 'rgba(214,228,255,0.16)',
  steel: '#8C95A0',
  thumb: '#FFFFFF',
  border: 'rgba(12,14,17,0.12)',
  edge: 'rgba(255,255,255,0.95)',
  text: '#0C0E11',
  textSecondary: '#495059',
  textTertiary: '#555C66',
  heat: '#FF5A1F',
  onHeat: '#190700',
  fire: '#B83604',
  amber: '#8A4700',
  hotSurface: '#FFE3D6',
  ice: '#1C6586',
  iceSurface: '#D8EAF3',
  live: '#16703A',
  danger: '#B9281E',
  dangerSurface: '#FBE3E1',
  cream: '#0C0E11',
  onCream: '#FFFFFF',
  onAvatar: 'rgba(0,0,0,0.8)',
  bar: 'rgba(248,250,251,0.97)',
  overlay: 'rgba(12,14,17,0.4)',
  shadow: '#0C0E11',
  logoDot: '#0C0E11',
  onSwitch: '#FFFFFF',
};

export const palettes: Record<ColorScheme, ThemeColors> = { dark, light };

type Stops = readonly [string, string, ...string[]];

export type ThemeGradients = {
  /** 5 niveles del mapa de calor, de "sin actividad" a "máxima intensidad". */
  heat: readonly [string, string, string, string, string];
  /** De nada al fondo de la pantalla: la lista se apaga detrás de lo que queda fijo abajo. */
  fade: Stops;
  /** La luz del taller, que entra por arriba: fría siempre, tibia donde hay fuego. */
  light: Stops;
  /** Una placa de acero, iluminada de arriba. */
  plate: Stops;
  /** La misma placa, recién salida del fuego. */
  hotPlate: Stops;
  /** Donde se mueve una figura, oscuro en los dos temas, y la sombra que deja leer encima. */
  stage: Stops;
  stageFade: Stops;
  /** El canto de un disco frío. */
  disc: Stops;
  /** Un botón que enciende algo. */
  ember: Stops;
  /** El reflejo que recorre el metal encendido. */
  shine: Stops;
  /** Fondos del avatar sin foto: el nombre decide cuál le toca a cada persona. */
  avatars: readonly Stops[];
};

const avatars: readonly Stops[] = [
  ['#DCE1E6', '#A9B2BC'],
  ['#C8D5DC', '#8CA3B3'],
  ['#D3DBD0', '#9DAD98'],
  ['#E6D6CC', '#BCA08F'],
  ['#DEDAD2', '#ADA698'],
  ['#D3DADF', '#98A5AD'],
];

export const gradientSets: Record<ColorScheme, ThemeGradients> = {
  dark: {
    heat: ['#262C34', '#6A2310', '#B93C12', '#FF5A1F', '#FFB347'],
    fade: ['rgba(11,13,17,0)', '#0B0D11'],
    light: ['#2A333F', '#161B22', 'rgba(11,13,17,0)'],
    plate: ['#20262E', '#161A20'],
    hotPlate: ['#44200F', '#201A1A', '#161A20'],
    stage: ['#333C48', '#1A2028', '#10141A'],
    stageFade: ['rgba(14,17,22,0)', 'rgba(14,17,22,0.94)'],
    disc: ['#8A94A1', '#4A525D', '#272C34'],
    ember: ['#FF7A33', '#FF5A1F', '#F0480C'],
    shine: ['rgba(255,226,190,0)', 'rgba(255,226,190,0.5)', 'rgba(255,226,190,0)'],
    avatars,
  },
  light: {
    heat: ['#DFE2E7', '#FFC9B2', '#FF9A6E', '#FF5A1F', '#B93406'],
    fade: ['rgba(237,240,243,0)', '#EDF0F3'],
    light: ['#C9D3DE', '#E0E6EC', 'rgba(237,240,243,0)'],
    plate: ['#FFFFFF', '#F7F9FA'],
    hotPlate: ['#FFD3BD', '#FFF4EE', '#FFFFFF'],
    stage: ['#333C48', '#1A2028', '#10141A'],
    stageFade: ['rgba(14,17,22,0)', 'rgba(14,17,22,0.94)'],
    disc: ['#9AA4B0', '#69727E', '#3B424C'],
    ember: ['#FF7A33', '#FF5A1F', '#F0480C'],
    shine: ['rgba(255,226,190,0)', 'rgba(255,226,190,0.5)', 'rgba(255,226,190,0)'],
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
 * Lo que sale de la app como imagen (historias y recorridos): sus colores son los mismos en los dos
 * temas.
 */
export const shareColors = {
  steel: '#0B0D11',
  fire: '#FF5A1F',
  amber: '#FFB347',
  ink: '#0C0E11',
  inkSoft: '#525963',
  white: '#F4F6F8',
  whiteSoft: '#A3AAB4',
  line: 'rgba(255,255,255,0.18)',
  /** Apaga la pieza de "Calor" hacia abajo. */
  fade: {
    colors: ['rgba(11,13,17,0)', 'rgba(11,13,17,0)', '#0B0D11'],
    locations: [0, 0.22, 0.5],
  },
} as const;

/**
 * Dos familias. Big Shoulders, angosta y de taller, para cifras y títulos: entra enorme en un
 * teléfono. Geist para todo lo que se lee y lo que se toca.
 */
export const fonts = {
  display: 'BigShouldersDisplay_800ExtraBold',
  displayBold: 'BigShouldersDisplay_700Bold',
  text: 'Geist_400Regular',
  textMedium: 'Geist_500Medium',
  textSemibold: 'Geist_600SemiBold',
  textBold: 'Geist_700Bold',
} as const;

export const type = {
  /** La racha: el número más grande de la app. */
  hero: { fontFamily: fonts.display, fontSize: 184, lineHeight: 184, letterSpacing: -3 },
  /** El número que manda dentro de una placa. */
  big: { fontFamily: fonts.display, fontSize: 60, lineHeight: 70, letterSpacing: -0.5 },
  /** El cronómetro de una carrera y los números de la serie en curso. */
  timer: { fontFamily: fonts.displayBold, fontSize: 84, lineHeight: 88, letterSpacing: -0.5 },
  title: { fontFamily: fonts.display, fontSize: 44, lineHeight: 52, letterSpacing: 0 },
  name: { fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 34, letterSpacing: 0.1 },
  stat: { fontFamily: fonts.displayBold, fontSize: 32, lineHeight: 36, letterSpacing: 0 },
  cardTitle: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 23, letterSpacing: -0.3 },
  /** Cifras en una fila. */
  value: { fontFamily: fonts.displayBold, fontSize: 23, lineHeight: 27, letterSpacing: 0.2 },
  body: { fontFamily: fonts.text, fontSize: 16, lineHeight: 23, letterSpacing: -0.1 },
  bodySm: { fontFamily: fonts.text, fontSize: 14, lineHeight: 20 },
  /** Nombre de un campo, encabezado de una columna. */
  label: { fontFamily: fonts.textMedium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.textMedium, fontSize: 13, lineHeight: 17 },
  button: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 23, letterSpacing: -0.3 },
  tab: { fontFamily: fonts.textMedium, fontSize: 11, lineHeight: 14 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

/** Lo de adentro siempre es menor que lo de afuera. */
export const radius = {
  cell: 3,
  small: 8,
  control: 14,
  surface: 22,
  sheet: 30,
  pill: 999,
} as const;

export const size = {
  cta: 56,
  /** Mínimo cómodo para el dedo en Android. */
  touch: 48,
  avatar: 44,
  avatarProfile: 88,
  tabBar: 64,
  restBar: 64,
  yearCell: 10.4,
} as const;

/** Tamaño de cada ícono según dónde va. */
export const iconSize = { pill: 14, inline: 16, row: 18, button: 22, tab: 24, empty: 32 } as const;

/** Grosor del trazo de los íconos en pt. No cambia con el tamaño: lo fija `app/_layout.tsx`. */
export const iconStroke = { regular: 1.9, bold: 2.6 } as const;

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
