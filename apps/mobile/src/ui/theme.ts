/**
 * Tokens del design system (docs/16-design-system.md). La pantalla es aire: fondo claro, tarjetas
 * blancas y un cielo de color que dice en qué sección o estado estás. El naranja es calor y solo
 * aparece donde hay esfuerzo. Ningún componente usa un valor suelto: todo sale de acá.
 */

export type ColorScheme = 'dark' | 'light';

const light = {
  bg: '#F5F6FA',
  /** Las tarjetas y lo que flota: hojas, barra, avisos. */
  surface: '#FFFFFF',
  /** Botones callados, campos de texto y el círculo de un ícono. */
  control: '#E9ECF4',
  track: '#E3E6EB',
  /** La opción elegida de un selector. */
  thumb: '#FFFFFF',
  /** Un interruptor apagado: 3:1 con la tarjeta. */
  switchOff: '#8B93A0',
  border: 'rgba(20,22,28,0.08)',
  text: '#151928',
  textSecondary: '#555A66',
  textTertiary: '#636874',
  /** Calor como relleno, siempre con `onHeat` encima. */
  heat: '#FF712E',
  onHeat: '#260B00',
  /** Calor como texto o ícono. */
  fire: '#C03A06',
  amber: '#8A5000',
  hotSurface: '#FFEDE3',
  ice: '#1D6590',
  iceSurface: '#E1EFF8',
  live: '#16703A',
  liveSurface: '#DFF3E6',
  danger: '#B9281E',
  dangerSurface: '#FCE6E4',
  /** El botón principal: lo contrario del fondo. */
  ink: '#151928',
  onInk: '#FFFFFF',
  /** Iniciales sobre el fondo de un avatar. */
  onAvatar: 'rgba(0,0,0,0.8)',
  overlay: 'rgba(20,22,28,0.36)',
  /** El acero de una barra. */
  steel: '#9AA1AC',
  /** La chispa del anillo del logo. */
  logoDot: '#151928',
  onSwitch: '#FFFFFF',
  /** Comida: cada macro y el agua tienen su color en toda la app. Son relleno, no texto. */
  protein: '#FF712E',
  carbs: '#F2B233',
  fat: '#2F9C8C',
  water: '#3C9BE0',
  /** Detrás del dibujo de un alimento, según qué es. */
  paperRed: '#FFE1D6',
  paperGreen: '#DDF1DC',
  paperYellow: '#FFEFC4',
  paperBlue: '#DCEBF9',
  inkRed: '#B0340A',
  inkGreen: '#23682F',
  inkYellow: '#7D5400',
  inkBlue: '#1D5C92',
} as const;

export type ThemeColors = { readonly [K in keyof typeof light]: string };

const dark: ThemeColors = {
  bg: '#10121A',
  surface: '#1D202C',
  control: '#2C3040',
  track: '#353A4E',
  thumb: '#484E66',
  switchOff: '#6F7683',
  border: 'rgba(255,255,255,0.09)',
  text: '#F5F6FA',
  textSecondary: '#B8BECE',
  textTertiary: '#9EA6BB',
  heat: '#FF712E',
  onHeat: '#260B00',
  fire: '#FF8450',
  amber: '#FFC05C',
  hotSurface: '#38201A',
  ice: '#8CC6EA',
  iceSurface: '#1A2C39',
  live: '#4ADB8A',
  liveSurface: '#15301F',
  danger: '#FF7A70',
  dangerSurface: '#381B1A',
  ink: '#F5F6FA',
  onInk: '#151928',
  onAvatar: 'rgba(0,0,0,0.8)',
  overlay: 'rgba(0,0,0,0.6)',
  steel: '#7D8490',
  logoDot: '#FFF1D6',
  onSwitch: '#FFFFFF',
  protein: '#FF712E',
  carbs: '#F5BE4B',
  fat: '#43B5A3',
  water: '#4FACEE',
  paperRed: '#43241A',
  paperGreen: '#1D3522',
  paperYellow: '#3B2F14',
  paperBlue: '#1B2F42',
  inkRed: '#FF9A6E',
  inkGreen: '#8AD697',
  inkYellow: '#FFCF6B',
  inkBlue: '#92C8F5',
};

export const palettes: Record<ColorScheme, ThemeColors> = { dark, light };

type Stops = readonly [string, string, ...string[]];

/** El cielo de una pantalla: su sección, o cómo vas. */
export type SkyName = 'plain' | 'ember' | 'ice' | 'gold' | 'field' | 'league';

export type ThemeGradients = {
  /** 5 niveles del mapa de calor, de "sin actividad" a "máxima intensidad". */
  heat: readonly [string, string, string, string, string];
  /** De nada al fondo de la pantalla: la lista se apaga detrás de lo que queda fijo abajo. */
  fade: Stops;
  /** Arriba de cada pantalla, hasta fundirse con el fondo. */
  skies: Record<SkyName, Stops>;
  /** Detrás de una figura en movimiento. */
  stage: Stops;
  /** El canto de un disco frío. */
  disc: Stops;
  /** La brasa, del centro al borde: fría, tibia y fundida. */
  brasa: Record<'cold' | 'hot' | 'molten', readonly [string, string, string, string]>;
  /** Fondos del avatar sin foto: el nombre decide cuál le toca a cada persona. */
  avatars: readonly Stops[];
};

const avatars: readonly Stops[] = [
  ['#FFD9C2', '#FFB48C'],
  ['#CFE4F5', '#9DC4E4'],
  ['#D5EFD9', '#A3D6AE'],
  ['#FFE7AE', '#F6C968'],
  ['#F9D3DA', '#EDA5B3'],
  ['#DDE1E8', '#B5BCC8'],
];

const brasa: ThemeGradients['brasa'] = {
  cold: ['#E3F2FC', '#A9D3EF', '#6FA9D6', '#4C86B8'],
  hot: ['#FFE29A', '#FFA24D', '#FF6F33', '#E9501A'],
  molten: ['#FFF3C4', '#FFC24A', '#FF7A2B', '#F04E14'],
};

export const gradientSets: Record<ColorScheme, ThemeGradients> = {
  light: {
    heat: ['#E6E8ED', '#FFD3BC', '#FFA67C', '#FF712E', '#C63E0A'],
    fade: ['rgba(245,246,250,0)', '#F5F6FA'],
    skies: {
      plain: ['#EAEDF2', 'rgba(245,246,250,0)'],
      ember: ['#FFDAC2', '#FFE9DB', 'rgba(245,246,250,0)'],
      ice: ['#C6DFF2', '#E2EEF7', 'rgba(245,246,250,0)'],
      league: ['#FFF1BA', '#FBF2DB', 'rgba(245,246,250,0)'],
      gold: ['#FFE3A3', '#FFF2D3', 'rgba(245,246,250,0)'],
      field: ['#C6F4E6', '#E2F4E7', 'rgba(245,246,250,0)'],
    },
    stage: ['#FFE3D2', '#FFF3EB'],
    disc: ['#9AA4B0', '#69727E', '#3B424C'],
    brasa,
    avatars,
  },
  dark: {
    heat: ['#2A2D34', '#5E2A18', '#A8431A', '#FF712E', '#FFB25C'],
    fade: ['rgba(16,18,26,0)', '#10121A'],
    skies: {
      plain: ['#1C1F26', 'rgba(16,18,26,0)'],
      ember: ['#3A1B10', '#1A1210', 'rgba(16,18,26,0)'],
      ice: ['#152A3A', '#10171E', 'rgba(16,18,26,0)'],
      league: ['#39275F', '#1B1832', 'rgba(16,18,26,0)'],
      gold: ['#2F2410', '#171410', 'rgba(16,18,26,0)'],
      field: ['#103330', '#101613', 'rgba(16,18,26,0)'],
    },
    stage: ['#2E323B', '#16181D'],
    disc: ['#8A94A1', '#4A525D', '#272C34'],
    brasa,
    avatars,
  },
};

/** La cara de la brasa: la misma en los dos temas. */
export const brasaColors = {
  face: '#3A1204',
  band: '#FFFFFF',
  stripe: '#E9501A',
  tongue: '#FF7A5A',
  shine: 'rgba(255,255,255,0.45)',
} as const;

type World = {
  sky: Stops;
  far: string;
  middle: string;
  near: string;
  /** El camino y el mástil. */
  trail: string;
  /** El sol o la luna. */
  sun: string;
  /** Lo que se escribe sobre el cielo. */
  ink: string;
  /** El cielo es oscuro: los íconos del sistema van claros. */
  light: boolean;
};

type Worlds = Record<'dawn' | 'day' | 'dusk' | 'night', World>;

const night: World = {
  sky: ['#1B2350', '#3A3F7A', '#7A6A9E'],
  far: '#4A4B85',
  middle: '#34376B',
  near: '#1F2450',
  trail: '#C9CBF2',
  sun: '#F6F1DC',
  ink: '#FFFFFF',
  light: true,
};

/** El paisaje según la hora. En oscuro es el mismo lugar con menos luz. */
const worldSets: Record<ColorScheme, Worlds> = {
  light: {
    dawn: {
      sky: ['#FFC6A8', '#FFE3CE', '#FFF4E8'],
      far: '#F3BFA6',
      middle: '#E59C82',
      near: '#C9705A',
      trail: '#FFE9DC',
      sun: '#FFF3DA',
      ink: '#2A1009',
      light: false,
    },
    day: {
      sky: ['#9FD3F5', '#CDEAFA', '#F1F9FD'],
      far: '#B4D8EA',
      middle: '#86BFCB',
      near: '#4E9A8C',
      trail: '#EAFBF3',
      sun: '#FFFFFF',
      ink: '#0B2A3A',
      light: false,
    },
    dusk: {
      sky: ['#FF9E6B', '#FFC48F', '#FFE7C7'],
      far: '#F2A27F',
      middle: '#CF6F62',
      near: '#8E4152',
      trail: '#FFE2CF',
      sun: '#FFF1C9',
      ink: '#2A1009',
      light: false,
    },
    night,
  },
  dark: {
    dawn: {
      sky: ['#3B2333', '#6E3F45', '#B06A5A'],
      far: '#7A4850',
      middle: '#573343',
      near: '#351F31',
      trail: '#F3CDBB',
      sun: '#FFE3C2',
      ink: '#FFFFFF',
      light: true,
    },
    day: {
      sky: ['#10303F', '#1F5262', '#4A8790'],
      far: '#2E6670',
      middle: '#1E4C54',
      near: '#12343A',
      trail: '#CDEDE4',
      sun: '#E9F6F4',
      ink: '#FFFFFF',
      light: true,
    },
    dusk: {
      sky: ['#46202B', '#8A3F3A', '#D07A4C'],
      far: '#8E4642',
      middle: '#5F2C3A',
      near: '#361A2B',
      trail: '#FAD3B8',
      sun: '#FFE2AE',
      ink: '#FFFFFF',
      light: true,
    },
    night: {
      ...night,
      sky: ['#0B1030', '#1E2350', '#443F70'],
      far: '#2C2E5C',
      middle: '#1E2148',
      near: '#141733',
    },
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
  fire: '#FF712E',
  amber: '#FFB347',
  ink: '#260B00',
  inkSoft: '#525963',
  white: '#F4F6F8',
  line: 'rgba(38,11,0,0.22)',
  /** El fondo de "Calor" y su brasa. */
  heat: ['#FFB86B', '#FF8A47', '#FF712E'],
  sun: ['#FFE0A3', '#FFB35A', 'rgba(255,122,53,0)'],
} as const;

/**
 * Los carteles de las publicaciones: el fondo, el disco y lo escrito. Iguales en los dos temas, y con
 * 4,5:1 o más entre lo escrito y cualquiera de sus tres colores.
 */
export const posterColors = {
  orange: { bg: '#FF712E', deep: '#F0571A', lift: '#FF8650', ink: '#1F0D04' },
  blue: { bg: '#1C5C9C', deep: '#144A82', lift: '#2769AD', ink: '#FFFFFF' },
  green: { bg: '#1E7443', deep: '#145A32', lift: '#267E4C', ink: '#FFFFFF' },
  gold: { bg: '#F6B62F', deep: '#E6A01A', lift: '#FBC85A', ink: '#1E1503' },
} as const;
export type PosterTone = keyof typeof posterColors;

/** La pastilla de lo que está en curso: negra en los dos temas, como la isla del teléfono. */
export const islandColors = {
  bg: '#10121A',
  edge: 'rgba(255,255,255,0.14)',
  /** Lo que queda de descanso. */
  rest: '#5A2A14',
  ink: '#FFFFFF',
  soft: '#C3C9D2',
  action: '#FFFFFF',
  actionInk: '#10121A',
} as const;

/** Lo escrito sobre una foto: igual en los dos temas, porque la foto no cambia con ellos. */
export const coverColors = {
  scrim: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0.78)'],
  ink: '#FFFFFF',
  inkSoft: 'rgba(255,255,255,0.82)',
} as const;

/** Una sola familia, Geist: el peso y el tamaño hacen la jerarquía. */
export const fonts = {
  text: 'Geist_400Regular',
  textMedium: 'Geist_500Medium',
  textSemibold: 'Geist_600SemiBold',
  textBold: 'Geist_700Bold',
} as const;

/** Todas las cifras del mismo ancho: un número que cambia no empuja a lo de al lado. */
const figures = { fontVariant: ['tabular-nums'] as 'tabular-nums'[] };

export const type = {
  /** El número de la brasa: el más grande de la app. */
  hero: {
    fontFamily: fonts.textBold,
    fontSize: 104,
    lineHeight: 112,
    letterSpacing: -5,
    ...figures,
  },
  /** El número que manda dentro de una tarjeta. */
  big: {
    fontFamily: fonts.textBold,
    fontSize: 42,
    lineHeight: 50,
    letterSpacing: -1.6,
    ...figures,
  },
  /** El cronómetro de una carrera y los números de la serie en curso. */
  timer: {
    fontFamily: fonts.textBold,
    fontSize: 64,
    lineHeight: 72,
    letterSpacing: -2.6,
    ...figures,
  },
  title: { fontFamily: fonts.textBold, fontSize: 32, lineHeight: 38, letterSpacing: -1 },
  name: { fontFamily: fonts.textBold, fontSize: 21, lineHeight: 27, letterSpacing: -0.5 },
  stat: {
    fontFamily: fonts.textBold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.8,
    ...figures,
  },
  cardTitle: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 23, letterSpacing: -0.3 },
  /** Cifras en una fila. */
  value: {
    fontFamily: fonts.textSemibold,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.3,
    ...figures,
  },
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
  cell: 5,
  small: 12,
  control: 18,
  surface: 24,
  sheet: 34,
  pill: 999,
} as const;

/** Solo dan sombra las tarjetas y lo que flota. */
export const shadow = {
  card: '0px 5px 18px rgba(29,38,72,0.07)',
  float: '0px 10px 32px rgba(20,22,28,0.16)',
} as const;

export const size = {
  cta: 60,
  /** Mínimo cómodo para el dedo en Android. */
  touch: 48,
  avatar: 46,
  avatarProfile: 96,
  /** La barra de abajo, y lo que flota sobre el borde. */
  tabBar: 66,
  tabBarGap: 10,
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
  worlds: Worlds;
};

export function getTheme(scheme: ColorScheme): Theme {
  return {
    scheme,
    colors: palettes[scheme],
    gradients: gradientSets[scheme],
    worlds: worldSets[scheme],
  };
}

/** Tema por defecto si el usuario nunca eligió (docs/16 §2.1). */
export const DEFAULT_SCHEME: ColorScheme = 'light';
