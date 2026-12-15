// Valores medidos del Figma (docs/16-design-system.md §9); se confirman en Dev Mode en T-04.
export const colors = {
  bg: '#0D0C0A',
  surface: '#171614',
  surfaceRaised: '#1F1D1A',
  track: '#2B2723',
  cellEmpty: '#231F1C',
  border: 'rgba(255,255,255,0.07)',
  text: '#FFFFFF',
  textSecondary: '#9C958D',
  textTertiary: '#6B655E',
  ember: '#A9360C',
  fire: '#FF4D1A',
  flame: '#FD822B',
  amber: '#FFB23E',
  glow: '#FCCA79',
  hotSurface: '#2A1610',
  hotSurfaceStrong: '#331A14',
  ice: '#8CCBFF',
  iceSurface: '#18222B',
  live: '#3DDC84',
  liveSurface: '#0F2A1C',
  danger: '#FF5A4F',
  gold: '#FFC53D',
  cream: '#F2EEE6',
  onCream: '#0D0C0A',
  podiumSilver: '#3A3734',
  podiumBronze: '#5A2A14',
} as const;

export const gradients = {
  primary: ['#FFB23E', '#FF4D1A'],
  ring: ['#A9360C', '#FF4D1A', '#FD822B', '#FFB23E', '#FCCA79'],
  heat: ['#231F1C', '#A9360C', '#FF4D1A', '#FFB23E', '#FCCA79'],
  share: ['#FF5A1F', '#C2310E'],
  podiumBronze: ['#5A2A14', '#3B1D10'],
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
  hero: { fontFamily: fonts.displayBlack, fontSize: 96, lineHeight: 100, letterSpacing: -2 },
  timer: { fontFamily: fonts.display, fontSize: 60, lineHeight: 64, letterSpacing: -1 },
  stat: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34 },
  name: { fontFamily: fonts.displayBold, fontSize: 22, lineHeight: 26 },
  cardTitle: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.text, fontSize: 15, lineHeight: 21 },
  bodySm: { fontFamily: fonts.text, fontSize: 13, lineHeight: 18 },
  label: {
    fontFamily: fonts.textSemibold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
  },
  button: { fontFamily: fonts.textSemibold, fontSize: 17, lineHeight: 22 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { cell: 8, input: 10, card: 20, sheet: 28, pill: 999 } as const;

/** Medidas de docs/16-design-system.md §4 y §5. */
export const size = {
  cta: 60,
  iconButton: 44,
  avatarHeader: 46,
  tabBar: 66,
  tabBarPlus: 56,
  icon: 24,
  iconStroke: 1.75,
} as const;
