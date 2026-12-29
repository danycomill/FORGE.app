import { fitExercises } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { Flame } from 'lucide-react-native';
import { useMemo, type Ref } from 'react';
import {
  StyleSheet,
  Text as NativeText,
  useWindowDimensions,
  View,
  type TextProps,
  type ViewInstance,
} from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import { Logo } from './logo';
import { StillPiece } from './piece';
import { fonts, radius, shareColors } from './theme';
import { useTheme } from './theme-provider';

/**
 * La tarjeta 9:16 para historias (T-26). Se dibuja del tamaño exacto en que
 * se exporta y se achica solo para mostrarla: la imagen sale nítida, sin estirar nada.
 */

/** Lo que mide una historia, en píxeles. */
export const storySize = { width: 1080, height: 1920 } as const;

/** Las medidas de abajo son para una tarjeta de 276 × 490,67. */
const BASE_WIDTH = 276;

/** Renglones que entran aunque los nombres sean largos y ocupen dos líneas. */
const ROWS = 6;

export const shareTemplates = [
  { value: 'heat', label: 'Calor' },
  { value: 'receipt', label: 'Recibo' },
] as const;

export type ShareTemplate = (typeof shareTemplates)[number]['value'];

export type ShareExercise = {
  id: string;
  name: string;
  isPR: boolean;
  /** La mejor serie: "82,5 kg × 6". */
  best: string;
  /** "4 series". */
  sets: string;
  /** Lo que sumó: "1.980 kg". */
  total: string;
};

export type ShareContent = {
  /** "Sesión #312". */
  session: string;
  /** "miércoles 23 dic". */
  day: string;
  title: string;
  /** "1 h 12 min · Iron Club". */
  detail: string;
  /** El número grande y qué cuenta: "8.420" y "kg levantados". */
  hero: { value: string; label: string };
  /** Lo mismo para el pie del recibo: "8.420 kg". */
  total: string;
  exercises: readonly ShareExercise[];
  /** "47 días de racha", o nada si no hay. */
  streak: string | null;
  /** "@dani". */
  username: string;
};

type ShareCardProps = {
  template: ShareTemplate;
  content: ShareContent;
  /** Ancho en pantalla. */
  width: number;
  /** La vista para exportar: 1080 × 1920 píxeles, sin las esquinas redondeadas de la pantalla. */
  ref?: Ref<ViewInstance>;
};

export function ShareCard({ template, content, width, ref }: ShareCardProps) {
  const { colors } = useTheme();
  const { scale } = useWindowDimensions();
  const styles = useMemo(() => createStyles(storySize.width / scale / BASE_WIDTH), [scale]);
  const full = { width: storySize.width / scale, height: storySize.height / scale };
  const zoom = width / full.width;
  const frame = {
    width,
    height: full.height * zoom,
    borderRadius: (radius.sheet * width) / BASE_WIDTH,
  };
  const Template = template === 'heat' ? HeatTemplate : ReceiptTemplate;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={[
        content.title,
        `${content.hero.value} ${content.hero.label}`,
        content.streak,
      ]
        .filter(Boolean)
        .join(', ')}
      style={[frame, { borderWidth: 1, borderColor: colors.border }]}
    >
      <View style={[screenStyles.clip, frame]}>
        <View style={[screenStyles.zoom, full, { transform: [{ scale: zoom }] }]}>
          <View ref={ref} collapsable={false} style={full}>
            <Template content={content} styles={styles} />
          </View>
        </View>
      </View>
    </View>
  );
}

type TemplateProps = { content: ShareContent; styles: CardStyles };

/** El tamaño de letra del sistema no cuenta: la imagen es la misma en todos los teléfonos. */
const CardText = (props: TextProps) => <NativeText allowFontScaling={false} {...props} />;

const PRTag = ({ styles }: { styles: CardStyles }) => (
  <View style={styles.tag}>
    <CardText style={styles.tagText}>PR</CardText>
  </View>
);

const moreLabel = (more: number) => `y ${more} ${more === 1 ? 'ejercicio' : 'ejercicios'} más`;

/** Calor: la pieza al rojo, el número grande y lo que se hizo, sobre acero. */
function HeatTemplate({ content, styles }: TemplateProps) {
  const { hero, streak } = content;
  const { shown, more } = fitExercises(content.exercises, ROWS);
  return (
    <View style={styles.heat}>
      <View style={styles.piece}>
        <StillPiece heat={0.5} size={styles.pieceSize.width} />
      </View>
      {/* La pieza se apaga hacia abajo: los textos van sobre acero. */}
      <LinearGradient {...shareColors.fade} style={StyleSheet.absoluteFill} />
      <View style={styles.header}>
        <Logo size={styles.logo.height} ink={shareColors.white} />
        <CardText style={styles.session}>{content.session}</CardText>
      </View>
      <View>
        <CardText numberOfLines={1} style={[styles.hero, styles.heroSize(hero.value)]}>
          {hero.value}
        </CardText>
        <CardText style={styles.heroLabel}>{hero.label}</CardText>
        <CardText numberOfLines={2} style={styles.title}>
          {content.title}
        </CardText>
        <CardText style={styles.detail}>{content.detail}</CardText>
        <View style={styles.line} />
        <View style={styles.items}>
          {shown.map(({ id, name, isPR, best }) => (
            <View key={id} style={styles.itemRow}>
              <CardText numberOfLines={2} style={styles.heatName}>
                {name}
              </CardText>
              {isPR ? <PRTag styles={styles} /> : null}
              <CardText style={styles.heatValue}>{best}</CardText>
            </View>
          ))}
          {more > 0 ? <CardText style={styles.detail}>{moreLabel(more)}</CardText> : null}
        </View>
        <View style={styles.line} />
        <View style={styles.pair}>
          {streak ? (
            <View style={styles.streak}>
              <Flame
                color={shareColors.fire}
                fill={shareColors.fire}
                size={styles.flame.width}
                strokeWidth={1}
                absoluteStrokeWidth={false}
              />
              <CardText style={styles.streakText}>{streak}</CardText>
            </View>
          ) : null}
          <CardText style={styles.username}>{content.username}</CardText>
        </View>
      </View>
    </View>
  );
}

/** Recibo: un ticket de papel sobre acero, con lo que se hizo en cada ejercicio y el total. */
function ReceiptTemplate({ content, styles }: TemplateProps) {
  const { streak } = content;
  const { shown, more } = fitExercises(content.exercises, ROWS);
  return (
    <View style={styles.table}>
      <TornEdge styles={styles} />
      <View style={styles.paper}>
        <View>
          <View style={styles.paperLogo}>
            <Logo size={styles.paperLogoSize.height} ink={shareColors.ink} dot={shareColors.ink} />
          </View>
          <CardText style={styles.paperSession}>
            {content.session} · {content.day}
          </CardText>
        </View>
        <Dashes styles={styles} />
        <View>
          <CardText numberOfLines={2} style={styles.paperTitle}>
            {content.title}
          </CardText>
          <CardText numberOfLines={2} style={styles.paperDetail}>
            {content.detail}
          </CardText>
        </View>
        <Dashes styles={styles} />
        <View style={styles.items}>
          {shown.map(({ id, name, isPR, best, sets, total }) => (
            <View key={id}>
              <View style={styles.itemTop}>
                <CardText numberOfLines={1} style={styles.itemName}>
                  {name}
                </CardText>
                {isPR ? <PRTag styles={styles} /> : null}
              </View>
              <View style={styles.itemBottom}>
                <CardText numberOfLines={1} style={styles.itemDetail}>
                  {sets} · mejor {best}
                </CardText>
                <CardText style={styles.itemTotal}>{total}</CardText>
              </View>
            </View>
          ))}
          {more > 0 ? <CardText style={styles.itemDetail}>{moreLabel(more)}</CardText> : null}
        </View>
        <Dashes styles={styles} />
        <View style={styles.header}>
          <CardText style={styles.totalLabel}>Total</CardText>
          <CardText style={styles.total}>{content.total}</CardText>
        </View>
        <Dashes styles={styles} />
        <View style={styles.pair}>
          {streak ? (
            <View style={styles.streak}>
              <Flame
                color={shareColors.fire}
                fill={shareColors.fire}
                size={styles.flame.width}
                strokeWidth={1}
                absoluteStrokeWidth={false}
              />
              <CardText style={styles.paperStreak}>{streak}</CardText>
            </View>
          ) : null}
          <CardText style={styles.paperUsername}>{content.username}</CardText>
        </View>
      </View>
      <TornEdge styles={styles} down />
    </View>
  );
}

const TEETH = 24;

/** El borde del papel cortado contra los dientes de la impresora. */
function TornEdge({ styles, down = false }: { styles: CardStyles; down?: boolean }) {
  const teeth = Array.from({ length: TEETH }, (_, i) => `L${2 * i + 1} 0L${2 * i + 2} 1`).join('');
  return (
    <Svg
      {...styles.edge}
      viewBox={`0 0 ${TEETH * 2} 1`}
      preserveAspectRatio="none"
      style={down ? styles.edgeDown : styles.edgeUp}
    >
      <Path d={`M0 1${teeth}Z`} fill={shareColors.white} />
    </Svg>
  );
}

/** Rayitas y huecos iguales, que empiezan y terminan en rayita. */
const DASHES = 34;

function Dashes({ styles }: { styles: CardStyles }) {
  const { width, height } = styles.dashes;
  return (
    <Svg width={width} height={height}>
      <Line
        x1={0}
        x2={width}
        y1={height / 2}
        y2={height / 2}
        stroke={shareColors.inkSoft}
        strokeWidth={height / 3}
        strokeDasharray={width / (2 * DASHES - 1)}
      />
    </Svg>
  );
}

const screenStyles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  zoom: { transformOrigin: 'top left' },
});

const MARGIN = 20;
const PAPER_WIDTH = BASE_WIDTH - 2 * MARGIN;
const PAPER_PADDING = 16;

type CardStyles = ReturnType<typeof createStyles>;

/** `k`: cuánto mide en este teléfono un punto de esa tarjeta. */
function createStyles(k: number) {
  const font = (family: keyof typeof fonts, size: number, lineHeight: number, spacing = 0) => ({
    fontFamily: fonts[family],
    fontSize: size * k,
    lineHeight: lineHeight * k,
    letterSpacing: spacing * k,
  });
  const { ink, inkSoft, white, whiteSoft, amber } = shareColors;

  return {
    ...StyleSheet.create({
      header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
      // Un texto largo pasa al renglón de abajo antes que cortarse.
      pair: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        columnGap: 8 * k,
      },
      tag: {
        alignItems: 'center',
        justifyContent: 'center',
        width: 22 * k,
        height: 15 * k,
        borderRadius: radius.pill,
        backgroundColor: amber,
      },
      tagText: { ...font('textBold', 9, 12), color: ink },
      streak: { flexDirection: 'row', alignItems: 'center', gap: 7 * k },

      heat: {
        flex: 1,
        justifyContent: 'space-between',
        overflow: 'hidden',
        padding: MARGIN * k,
        backgroundColor: shareColors.steel,
      },
      // Se sale por la derecha y por arriba: es más grande que la tarjeta.
      piece: { position: 'absolute', top: 6 * k, right: -58 * k },
      pieceSize: { width: 272 * k },
      logo: { height: 13 * k },
      session: { ...font('textSemibold', 11, 16, -0.1), color: white },
      hero: { ...font('textBold', 64, 62, -2.8), color: white },
      heroLabel: { ...font('textMedium', 13, 18, -0.1), color: whiteSoft },
      title: { ...font('textBold', 15, 20, -0.3), marginTop: 10 * k, color: white },
      detail: { ...font('text', 11, 15, -0.1), color: whiteSoft },
      line: { height: k, marginVertical: 9 * k, backgroundColor: shareColors.line },
      items: { gap: 5 * k },
      itemRow: { flexDirection: 'row', alignItems: 'center', gap: 6 * k },
      heatName: { ...font('text', 12, 16, -0.1), flexShrink: 1, color: white },
      heatValue: {
        ...font('textSemibold', 12, 16, -0.18),
        marginLeft: 'auto',
        color: white,
        fontVariant: ['tabular-nums'],
      },
      streakText: { ...font('textBold', 12, 18, -0.2), color: white },
      username: { ...font('textMedium', 11.5, 18), marginLeft: 'auto', color: whiteSoft },

      table: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: shareColors.steel,
      },
      paper: {
        gap: 8 * k,
        width: PAPER_WIDTH * k,
        paddingVertical: 14 * k,
        paddingHorizontal: PAPER_PADDING * k,
        backgroundColor: shareColors.white,
      },
      // Se montan un poco sobre el papel: si no, se ve una línea en la unión.
      edgeUp: { marginBottom: -k / 2 },
      edgeDown: { marginTop: -k / 2, transform: [{ scaleY: -1 }] },
      paperLogo: { alignItems: 'center', paddingVertical: 3 * k },
      paperLogoSize: { height: 17 * k },
      paperSession: { ...font('textMedium', 10.5, 14), color: inkSoft, textAlign: 'center' },
      paperTitle: { ...font('textBold', 15, 19, -0.3), color: ink },
      paperDetail: { ...font('text', 11, 15), color: inkSoft },
      itemTop: { flexDirection: 'row', alignItems: 'center', gap: 6 * k },
      itemBottom: { flexDirection: 'row', alignItems: 'center', gap: 6 * k },
      itemName: { ...font('textSemibold', 12, 16), flexShrink: 1, color: ink },
      itemDetail: { ...font('text', 10, 14), flexShrink: 1, color: inkSoft },
      itemTotal: {
        ...font('textSemibold', 11, 14),
        marginLeft: 'auto',
        color: ink,
        fontVariant: ['tabular-nums'],
      },
      totalLabel: { ...font('textBold', 13, 26, -0.1), color: ink },
      total: { ...font('textBold', 22, 26, -0.8), color: ink },
      paperStreak: { ...font('textBold', 11, 16), color: ink },
      paperUsername: { ...font('textMedium', 11, 16), marginLeft: 'auto', color: inkSoft },
    }),
    /** El número grande ocupa todo el ancho sin pasarse: `8.420` va a 64 y `108.420`, más chico. */
    heroSize: (value: string) => ({ fontSize: Math.min(64, 370 / value.length) * k }),
    flame: { width: 17 * k },
    edge: { width: PAPER_WIDTH * k, height: 6 * k },
    // Más alto que la línea: si no, el redondeo a píxeles le come un pedazo.
    dashes: { width: (PAPER_WIDTH - 2 * PAPER_PADDING) * k, height: 3 * k },
  };
}
