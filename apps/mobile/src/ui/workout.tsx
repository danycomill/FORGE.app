import { formatNumber, type Exercise, type PastSet, type TrackingType } from '@forge/shared';
import { Check, Minus, MoreHorizontal, Plus, SkipForward } from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  Pressable,
  TextInput,
  Vibration,
  View,
  type TextInputInstance,
} from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useSecondsUntil } from '@/lib/clock';
import { formatClock, parseDecimal } from '@/lib/labels';

import { IconButton, TextLink } from './buttons';
import { ExerciseArt } from './exercise-art';
import { LoadedBar } from './loaded-bar';
import { springs } from './motion';
import { Plate } from './plate';
import { PrimaryButton } from './primary-button';
import { Sparks } from './sparks';
import { Text, useFitLabel } from './text';
import { fonts, iconSize, iconStroke, radius, shadow, size, space, type } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Componentes del entreno en vivo (docs/16-design-system.md §6). */

// ─── GhostLine ──────────────────────────────────────────────────────────────────

/** Modo Fantasma: la mejor marca del ejercicio, o el aviso de que hoy la superaste. */
export function GhostLine({ text, beaten = false }: { text: string; beaten?: boolean }) {
  return (
    <Text
      tone={beaten ? 'fire' : 'secondary'}
      accessibilityLiveRegion="polite"
      style={beaten && { fontFamily: fonts.textSemibold }}
    >
      {text}
    </Text>
  );
}

// ─── RestBar ────────────────────────────────────────────────────────────────────

type RestBarProps = {
  endsAt: string;
  totalSec: number;
  onAdd: () => void;
  onSkip: () => void;
  /** Se llama una vez cuando el descanso llega a cero. */
  onDone: () => void;
};

/** El descanso: la barra sale del fuego y se enfría mientras corre el tiempo. */
export function RestBar({ endsAt, totalSec, onAdd, onSkip, onDone }: RestBarProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const remaining = useSecondsUntil(endsAt);
  const left = totalSec > 0 ? Math.min(1, Math.max(0, remaining / totalSec)) : 0;
  const fill = useSharedValue(left);

  useEffect(() => {
    if (remaining <= 0) onDone();
  }, [remaining, onDone]);

  // Un segundo por segundo: la barra baja pareja y no a saltos.
  useEffect(() => {
    fill.value = withTiming(left, { duration: 1000, easing: Easing.linear });
  }, [left, fill]);
  const level = useAnimatedStyle(() => ({
    transform: [{ scaleX: fill.value }],
    backgroundColor: interpolateColor(
      fill.value,
      [0, 0.45, 1],
      [colors.iceSurface, colors.track, colors.hotSurface],
    ),
  }));

  return (
    <View style={styles.rest}>
      <Animated.View style={[styles.restFill, level]} />
      <View accessible style={styles.restTime}>
        <Text variant="stat">{formatClock(remaining)}</Text>
        <Text tone="secondary" numberOfLines={1} style={styles.shrink}>
          de descanso
        </Text>
      </View>
      <TextLink label="+15 s" accessibilityLabel="Sumar 15 segundos" onPress={onAdd} />
      <IconButton icon={SkipForward} accessibilityLabel="Saltar el descanso" onPress={onSkip} />
    </View>
  );
}

// ─── SetsTable ──────────────────────────────────────────────────────────────────

export type SetRow = {
  clientId: string;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  completed: boolean;
  isPR: boolean;
};

type SetField = 'weightKg' | 'reps' | 'durationSec';

type SetsTableProps = {
  trackingType: TrackingType;
  sets: readonly SetRow[];
  /** Series de la última vez, para la columna "Anterior". */
  previous: readonly PastSet[];
  onChange: (clientId: string, patch: Partial<Pick<SetRow, SetField>>) => void;
  /** Los botones − y +: cuánto sumarle al número que tenga la serie. */
  onStep: (clientId: string, field: SetField, by: number) => void;
  onToggle: (clientId: string) => void;
  onLongPress: (clientId: string, index: number) => void;
  /** Va con barra: se ven los discos que lleva cada lado. */
  barbell?: boolean;
  /** Con la serie que toca en grande arriba. Los ejercicios que no son el actual van sin eso. */
  focused?: boolean;
};

function pastLabel(trackingType: TrackingType, past: PastSet | undefined): string {
  if (!past) return '—';
  if (trackingType === 'time') return past.durationSec === null ? '—' : `${past.durationSec} s`;
  if (trackingType === 'reps') {
    if (past.reps === null) return '—';
    return past.weightKg ? `+${formatNumber(past.weightKg, 2)} × ${past.reps}` : `${past.reps}`;
  }
  if (past.weightKg === null || past.reps === null) return '—';
  return `${formatNumber(past.weightKg, 2)} × ${past.reps}`;
}

/** Las series de un ejercicio: número, kilos, repeticiones, la vez anterior y ✓. */
export function SetsTable({
  trackingType,
  sets,
  previous,
  onChange,
  onStep,
  onToggle,
  onLongPress,
  barbell = false,
  focused = true,
}: SetsTableProps) {
  const styles = useStyles();
  const fit = useFitLabel();
  const currentIndex = sets.findIndex((s) => !s.completed);
  const current = sets[currentIndex];
  const showKg = trackingType === 'weight_reps';
  const timed = trackingType === 'time';

  const [strike, setStrike] = useState(0);
  const [width, setWidth] = useState(0);
  const toggle = (clientId: string) => {
    if (sets.some((set) => set.clientId === clientId && !set.completed)) {
      Vibration.vibrate(20);
      setStrike((count) => count + 1);
    }
    // Cierra el teclado: así queda a la vista la barra de descanso.
    Keyboard.dismiss();
    onToggle(clientId);
  };

  return (
    <View style={styles.sets} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      {focused && current ? (
        <CurrentSet
          number={currentIndex + 1}
          set={current}
          barbell={barbell}
          trackingType={trackingType}
          onChange={(patch) => onChange(current.clientId, patch)}
          onStep={(field, by) => onStep(current.clientId, field, by)}
          onDone={() => toggle(current.clientId)}
        />
      ) : null}

      <View>
        <View style={styles.tableHeader}>
          <Text variant="caption" tone="tertiary" style={styles.colSet} {...fit}>
            Serie
          </Text>
          {showKg ? (
            <Text variant="caption" tone="tertiary" style={styles.colKg}>
              Kg
            </Text>
          ) : null}
          <Text variant="caption" tone="tertiary" style={styles.colReps}>
            {timed ? 'Seg' : 'Reps'}
          </Text>
          <Text variant="caption" tone="tertiary" style={styles.colPrev} {...fit}>
            Anterior
          </Text>
          <View style={styles.colCheck} />
        </View>

        {sets.map((set, index) => {
          const isCurrent = index === currentIndex;
          return (
            <Pressable
              key={set.clientId}
              onLongPress={() => onLongPress(set.clientId, index)}
              delayLongPress={400}
              style={styles.tableRow}
            >
              <View
                accessible
                accessibilityLabel={`Serie ${index + 1}${set.isPR ? ', récord' : ''}`}
                style={styles.colSet}
              >
                <Text
                  variant="value"
                  tone={set.isPR ? 'fire' : isCurrent || set.completed ? 'primary' : 'tertiary'}
                  numberOfLines={1}
                >
                  {set.isPR ? `${index + 1} PR` : index + 1}
                </Text>
              </View>
              {showKg ? (
                <NumberCell
                  value={set.weightKg}
                  decimal
                  dim={!set.completed && !isCurrent}
                  accessibilityLabel={`Kilos de la serie ${index + 1}`}
                  onCommit={(weightKg) => onChange(set.clientId, { weightKg })}
                />
              ) : null}
              <NumberCell
                value={timed ? set.durationSec : set.reps}
                dim={!set.completed && !isCurrent}
                accessibilityLabel={`${timed ? 'Segundos' : 'Repeticiones'} de la serie ${index + 1}`}
                onCommit={(value) =>
                  onChange(set.clientId, timed ? { durationSec: value } : { reps: value })
                }
              />
              <Text tone="tertiary" style={styles.colPrev} {...fit}>
                {pastLabel(trackingType, previous[index])}
              </Text>
              <CheckButton
                done={set.completed}
                label={`Serie ${index + 1} hecha`}
                onPress={() => toggle(set.clientId)}
              />
            </Pressable>
          );
        })}
      </View>
      <View pointerEvents="none" style={styles.sparks}>
        <Sparks strike={strike} x={width / 2} y={SPARKS_AT} reach={width * 0.6} />
      </View>
    </View>
  );
}

/** El botón de marcar: de ahí saltan las chispas. */
const SPARKS_AT = 212;

type CurrentSetProps = {
  number: number;
  set: SetRow;
  barbell: boolean;
  trackingType: TrackingType;
  onChange: (patch: Partial<Pick<SetRow, SetField>>) => void;
  onStep: (field: SetField, by: number) => void;
  onDone: () => void;
};

/**
 * La serie que toca, en grande: se lee con la barra en la mano y se ajusta con un pulgar. Queda
 * siempre en el mismo lugar, así marcar una serie tras otra es tocar el mismo punto.
 */
function CurrentSet({
  number,
  set,
  barbell,
  trackingType,
  onChange,
  onStep,
  onDone,
}: CurrentSetProps) {
  const styles = useStyles();
  return (
    <View style={styles.current}>
      <View style={styles.dials}>
        {trackingType === 'weight_reps' ? (
          <Dial
            unit="kg"
            name="kilos"
            beside={
              barbell && set.weightKg !== null ? (
                <LoadedBar weightKg={set.weightKg} height={56} hot />
              ) : null
            }
            decimal
            value={set.weightKg}
            onCommit={(weightKg) => onChange({ weightKg })}
            onMinus={() => onStep('weightKg', -2.5)}
            onPlus={() => onStep('weightKg', 2.5)}
          />
        ) : null}
        {trackingType === 'time' ? (
          <Dial
            unit="seg"
            name="segundos"
            value={set.durationSec}
            onCommit={(durationSec) => onChange({ durationSec })}
            onMinus={() => onStep('durationSec', -5)}
            onPlus={() => onStep('durationSec', 5)}
          />
        ) : (
          <Dial
            unit="reps"
            name="reps"
            value={set.reps}
            onCommit={(reps) => onChange({ reps })}
            onMinus={() => onStep('reps', -1)}
            onPlus={() => onStep('reps', 1)}
          />
        )}
      </View>
      <PrimaryButton heat icon={Check} label={`Marcar la serie ${number}`} onPress={onDone} />
    </View>
  );
}

type DialProps = {
  unit: string;
  /** Cómo lo nombra un lector de pantalla: "Subir kilos". */
  name: string;
  value: number | null;
  decimal?: boolean;
  /** Dibujo al lado del número, si entra. */
  beside?: ReactNode;
  onCommit: (value: number | null) => void;
  onMinus: () => void;
  onPlus: () => void;
};

/** Un número grande que se toca para escribirlo, con − y + a mano. */
function Dial({ unit, name, value, decimal, beside, onCommit, onMinus, onPlus }: DialProps) {
  const styles = useStyles();
  return (
    <View style={styles.dial}>
      {beside ? (
        <View pointerEvents="none" style={styles.beside}>
          {beside}
        </View>
      ) : null}
      <NumberCell
        big
        value={value}
        decimal={decimal}
        accessibilityLabel={`${unit} de la serie que toca`}
        onCommit={onCommit}
      />
      <View style={styles.dialControls}>
        <StepButton icon={Minus} label={`Bajar ${name}`} onPress={onMinus} />
        <Text tone="secondary">{unit}</Text>
        <StepButton icon={Plus} label={`Subir ${name}`} onPress={onPlus} />
      </View>
    </View>
  );
}

function StepButton({
  icon: Icon,
  label,
  onPress,
}: {
  icon: typeof Plus;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.step}
    >
      <Icon color={colors.text} size={iconSize.button} />
    </Touch>
  );
}

type NumberCellProps = {
  value: number | null;
  /** Kilos: acepta coma y es un poco más ancha. */
  decimal?: boolean;
  /** Todavía no le toca. */
  dim?: boolean;
  /** El número de la serie que toca. */
  big?: boolean;
  accessibilityLabel: string;
  onCommit: (value: number | null) => void;
};

/** El número grande baja de tamaño cuando no entra: "122,75" mide el doble que "80". */
const BIG_WIDTH = 230;
const bigFontSize = (length: number) =>
  Math.min(type.timer.fontSize, Math.floor(BIG_WIDTH / length));

/**
 * Celda editable. Mientras se escribe guarda el texto tal cual ("82,"); al terminar, el número.
 * Sin editar muestra el valor de afuera, así − y + se ven al instante.
 */
function NumberCell({
  value,
  decimal = false,
  dim = false,
  big = false,
  accessibilityLabel,
  onCommit,
}: NumberCellProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const shown = value === null ? '' : decimal ? formatNumber(value, 2) : String(value);
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;
  const text = draft ?? shown;
  // "122,75" no entra con el número en su tamaño.
  const isLong = text.length > 5;
  const input = useRef<TextInputInstance>(null);

  // Guarda a medida que se escribe: así marcar ✓ con el teclado abierto ya usa el número nuevo.
  const onChangeText = (typed: string) => {
    setDraft(typed);
    const parsed = decimal
      ? parseDecimal(typed)
      : typed.trim() === ''
        ? null
        : Number.parseInt(typed, 10);
    if (parsed !== null && Number.isNaN(parsed)) return;
    const next = parsed === null ? null : Math.min(1000, parsed);
    if (next !== value) onCommit(next);
  };

  // En Android un campo centrado se queda con el deslizamiento que empieza sobre él. Mientras no se
  // edita, el toque lo recibe la celda: así la pantalla se puede mover desde ahí.
  return (
    <Pressable accessible={false} onPress={() => input.current?.focus()}>
      <View collapsable={false} pointerEvents={editing ? 'auto' : 'none'}>
        <TextInput
          ref={input}
          value={text}
          onChangeText={onChangeText}
          onFocus={() => setDraft(shown)}
          onBlur={() => setDraft(null)}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          returnKeyType="done"
          selectTextOnFocus
          placeholder={big ? '0' : '—'}
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.fire}
          // La celda no crece con la letra del sistema: el número, hasta donde entra.
          maxFontSizeMultiplier={isLong || big ? 1 : 1.3}
          accessibilityLabel={accessibilityLabel}
          style={[
            styles.input,
            big
              ? [styles.inputBig, { fontSize: bigFontSize(Math.max(1, text.length)) }]
              : [decimal ? styles.colKg : styles.colReps, dim && styles.inputDim],
            isLong && !big && styles.inputLong,
            editing && styles.inputEditing,
          ]}
        />
      </View>
    </Pressable>
  );
}

type CheckButtonProps = { done: boolean; label: string; onPress: () => void };

function CheckButton({ done, label, onPress }: CheckButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const filled = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    filled.value = done ? withSpring(1, springs.pop) : withTiming(0, { duration: 120 });
  }, [done, filled]);
  const fill = useAnimatedStyle(() => ({
    opacity: Math.min(1, filled.value * 2),
    transform: [{ scale: 0.6 + filled.value * 0.4 }],
  }));
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.colCheck}
    >
      <View style={styles.checkRing} />
      <Animated.View style={[styles.checkFill, fill]}>
        <Check color={colors.onHeat} size={iconSize.inline} strokeWidth={iconStroke.bold} />
      </Animated.View>
    </Pressable>
  );
}

type StepperProps = {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
};

/** "− 4 +" con su nombre arriba: ajuste rápido de un número. */
export function Stepper({ label, value, onMinus, onPlus }: StepperProps) {
  const styles = useStyles();
  return (
    <View style={styles.stepper}>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
      <View style={styles.dialControls}>
        <StepButton icon={Minus} label={`Bajar ${label.toLowerCase()}`} onPress={onMinus} />
        <Text variant="stat">{value}</Text>
        <StepButton icon={Plus} label={`Subir ${label.toLowerCase()}`} onPress={onPlus} />
      </View>
    </View>
  );
}

// ─── ExerciseSection ────────────────────────────────────────────────────────────

type ExerciseSectionProps = {
  name: string;
  subtitle: string;
  /** Con su dibujo: en movimiento y en grande si es el que se está haciendo. */
  exercise?: Pick<Exercise, 'slug' | 'equipment'>;
  /** Cómo va cada serie, cuando no se ven todas. */
  pips?: readonly ('done' | 'record' | 'left')[];
  /** El que se está haciendo: su nombre va más grande. */
  current?: boolean;
  /** Tocar el nombre lo pone como el que se está haciendo. */
  onPress?: () => void;
  /** Sin menú queda en modo lectura (detalle de una rutina). */
  onMenu?: () => void;
  /** Acciones propias en lugar del menú (editor de rutinas). */
  actions?: ReactNode;
  children?: ReactNode;
};

/** Un ejercicio: nombre, "Pecho · 2 de 5", su dibujo, su menú y lo que tenga adentro. */
export function ExerciseSection({
  name,
  subtitle,
  exercise,
  pips,
  current = false,
  onPress,
  onMenu,
  actions,
  children,
}: ExerciseSectionProps) {
  const styles = useStyles();
  return (
    <Plate hot={current}>
      <View style={styles.exerciseHeader}>
        <Touch
          sink="row"
          accessible={onPress !== undefined}
          accessibilityRole={onPress ? 'button' : undefined}
          accessibilityLabel={onPress ? `Hacer ${name} ahora` : undefined}
          pointerEvents={onPress ? 'auto' : 'none'}
          onPress={onPress}
          style={styles.opener}
        >
          {!current && exercise ? <ExerciseArt exercise={exercise} size={THUMB} /> : null}
          <View style={styles.names}>
            <Text variant={current ? 'name' : 'cardTitle'} numberOfLines={current ? 3 : 2}>
              {name}
            </Text>
            <Text variant="bodySm" tone="secondary">
              {subtitle}
            </Text>
            {pips ? (
              <View style={styles.pips}>
                {pips.map((state, index) => (
                  <View key={index} style={[styles.pip, styles[state]]} />
                ))}
              </View>
            ) : null}
          </View>
        </Touch>
        {current && exercise ? (
          <View style={styles.demo}>
            <ExerciseArt exercise={exercise} size={DEMO} moving bare />
          </View>
        ) : null}
        {actions}
        {onMenu ? (
          <View style={styles.menu}>
            <IconButton
              icon={MoreHorizontal}
              accessibilityLabel={`Opciones de ${name}`}
              onPress={onMenu}
            />
          </View>
        ) : null}
      </View>
      {children}
    </Plate>
  );
}

const DEMO = 184;
const THUMB = 76;
const STEP = 52;
const CHECK = 30;

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  rest: {
    height: size.restBar,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingLeft: space.xl,
    paddingRight: space.sm,
    overflow: 'hidden',
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    boxShadow: shadow.float,
  },
  restFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    transformOrigin: 'left',
    backgroundColor: colors.iceSurface,
  },
  restTime: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  sets: { gap: space.xl },
  current: { gap: space.lg },
  dials: { flexDirection: 'row', gap: space.md },
  dial: { flex: 1, gap: space.sm },
  beside: {
    position: 'absolute',
    right: 0,
    top: 0,
    height: type.timer.lineHeight,
    width: '46%',
    justifyContent: 'center',
  },
  dialControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  step: {
    width: STEP,
    height: STEP,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.control,
    boxShadow: shadow.card,
  },
  stepper: { flex: 1, gap: space.sm },
  tableHeader: {
    backgroundColor: colors.control,
    paddingVertical: space.sm,
    borderRadius: radius.small,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  tableRow: { minHeight: size.touch, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  colSet: { width: 46 },
  colKg: { width: 68 },
  colReps: { width: 48 },
  colPrev: { flex: 1, textAlign: 'right' },
  colCheck: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  checkRing: {
    width: CHECK,
    height: CHECK,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.textTertiary,
  },
  checkFill: {
    position: 'absolute',
    right: 0,
    width: CHECK,
    height: CHECK,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
  input: {
    height: 40,
    padding: 0,
    // El cursor y el subrayado ya marcan qué se edita: sin esto, en web se suma otro borde.
    outlineWidth: 0,
    borderBottomWidth: 1.5,
    borderBottomColor: 'transparent',
    color: colors.text,
    fontFamily: type.value.fontFamily,
    fontSize: type.value.fontSize,
    fontVariant: ['tabular-nums'],
  },
  inputBig: {
    width: '100%',
    height: type.timer.lineHeight + space.xs,
    fontFamily: type.timer.fontFamily,
    letterSpacing: type.timer.letterSpacing,
  },
  inputDim: { color: colors.textTertiary },
  inputLong: { fontSize: type.value.fontSize - 1 },
  inputEditing: { borderBottomColor: colors.fire },
  sparks: { position: 'absolute', left: 0, top: 0 },
  // Sale un poco de la placa: la figura manda y el texto igual entra al lado.
  demo: { marginTop: -space.lg, marginBottom: -space.md, marginRight: -space.lg },
  opener: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  names: { flex: 1, gap: 2 },
  pips: { flexDirection: 'row', gap: space.xs, paddingTop: space.sm },
  pip: { width: 22, height: 8, borderRadius: radius.cell },
  done: { backgroundColor: colors.heat },
  record: { backgroundColor: colors.amber },
  left: { backgroundColor: colors.track },
  exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  menu: { marginRight: -space.sm },
}));
