import { formatNumber, type PastSet, type TrackingType } from '@forge/shared';
import {
  Check,
  Dumbbell,
  Minus,
  MoreHorizontal,
  Plus,
  SkipForward,
  Timer,
  TrendingUp,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  Pressable,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from 'react-native';

import { useSecondsUntil } from '@/lib/clock';
import { formatClock, parseDecimal } from '@/lib/labels';

import { IconTile } from './icon-tile';
import { ProgressBar } from './stats';
import { Text, useFitLabel } from './text';
import { fonts, iconSize, iconStroke, radius, size, space, type } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Componentes de la pantalla 02 · Entreno en vivo (docs/16-design-system.md §5). */

// ─── GhostBanner ────────────────────────────────────────────────────────────────

/** Modo Fantasma: la mejor marca del ejercicio, o el aviso de que hoy la superaste. */
export function GhostBanner({ text, beaten = false }: { text: string; beaten?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.ghost, beaten && styles.ghostBeaten]}>
      <TrendingUp color={beaten ? colors.fire : colors.onAmber} size={iconSize.inline} />
      <Text variant="bodySm" tone={beaten ? 'fire' : 'ghost'} style={[styles.flex, styles.medium]}>
        {text}
      </Text>
    </View>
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

/** "Descanso 1:24" en una sola línea: barra de progreso, "+15s" y saltar. */
export function RestBar({ endsAt, totalSec, onAdd, onSkip, onDone }: RestBarProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const remaining = useSecondsUntil(endsAt);

  useEffect(() => {
    if (remaining <= 0) onDone();
  }, [remaining, onDone]);

  return (
    <View style={styles.rest}>
      <Timer color={colors.amberText} size={iconSize.row} />
      <View accessible style={styles.restTime}>
        <Text variant="bodySm" tone="secondary" numberOfLines={1} style={styles.medium}>
          Descanso
        </Text>
        <Text variant="counter">{formatClock(remaining)}</Text>
      </View>
      <View style={styles.flex}>
        <ProgressBar tone="amber" thin progress={totalSec > 0 ? 1 - remaining / totalSec : 1} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sumar 15 segundos"
        hitSlop={{ top: 8, bottom: 8 }}
        onPress={onAdd}
        style={({ pressed }) => [styles.restAdd, pressed && styles.pressed]}
      >
        <Text variant="bodySm" style={styles.strong}>
          +15s
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Saltar el descanso"
        hitSlop={{ top: 8, bottom: 8, right: 8 }}
        onPress={onSkip}
        style={({ pressed }) => [styles.restSkip, pressed && styles.pressed]}
      >
        <SkipForward color={colors.textSecondary} size={iconSize.row} />
      </Pressable>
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

/** Ancho (con letra normal) desde el que los steppers de kg y reps entran con la etiqueta al lado. */
const INLINE_STEPPERS_MIN_WIDTH = 428;

/** SERIE · ANTERIOR · KG · REPS · ✓. La serie actual va sobre una banda y abajo tiene steppers. */
export function SetsTable({
  trackingType,
  sets,
  previous,
  onChange,
  onStep,
  onToggle,
  onLongPress,
}: SetsTableProps) {
  const styles = useStyles();
  const { width, fontScale } = useWindowDimensions();
  const fit = useFitLabel();
  const currentIndex = sets.findIndex((s) => !s.completed);
  const current = sets[currentIndex];
  const showKg = trackingType === 'weight_reps';
  // Con kg y reps juntos, en la mayoría de los teléfonos el último "+" se salía de la tarjeta.
  const stacked = showKg && width / fontScale < INLINE_STEPPERS_MIN_WIDTH;
  const valueLabel = trackingType === 'time' ? 'SEG' : 'REPS';

  return (
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        <Text variant="label" tone="tertiary" style={styles.colSet} {...fit}>
          Serie
        </Text>
        <Text variant="label" tone="tertiary" style={styles.colPrev} {...fit}>
          Anterior
        </Text>
        {showKg ? (
          <Text variant="label" tone="tertiary" style={styles.colKg}>
            Kg
          </Text>
        ) : null}
        <Text variant="label" tone="tertiary" style={styles.colReps}>
          {valueLabel}
        </Text>
        <View style={styles.colCheck} />
      </View>

      {sets.map((set, index) => (
        <Pressable
          key={set.clientId}
          onLongPress={() => onLongPress(set.clientId, index)}
          delayLongPress={400}
          style={[styles.tableRow, index === currentIndex && styles.currentRow]}
        >
          {set.isPR ? (
            <View accessible accessibilityLabel={`Serie ${index + 1}, récord`} style={styles.pr}>
              <View style={styles.prTag}>
                <Text variant="tab" tone="onAccent" style={styles.prText}>
                  PR
                </Text>
              </View>
            </View>
          ) : (
            <Text
              variant="sectionTitle"
              tone={set.completed || index === currentIndex ? 'primary' : 'tertiary'}
              style={styles.colSet}
            >
              {index + 1}
            </Text>
          )}
          <Text variant="rowTitle" tone="tertiary" style={[styles.colPrev, styles.medium]} {...fit}>
            {pastLabel(trackingType, previous[index])}
          </Text>
          {showKg ? (
            <NumberCell
              value={set.weightKg}
              decimal
              highlighted={index === currentIndex}
              accessibilityLabel={`Kilos de la serie ${index + 1}`}
              onCommit={(weightKg) => onChange(set.clientId, { weightKg })}
            />
          ) : null}
          <NumberCell
            value={trackingType === 'time' ? set.durationSec : set.reps}
            highlighted={index === currentIndex}
            accessibilityLabel={`${trackingType === 'time' ? 'Segundos' : 'Repeticiones'} de la serie ${index + 1}`}
            onCommit={(value) =>
              onChange(
                set.clientId,
                trackingType === 'time' ? { durationSec: value } : { reps: value },
              )
            }
          />
          <CheckButton
            done={set.completed}
            label={`Marcar la serie ${index + 1}`}
            onPress={() => {
              // Cierra el teclado: así queda a la vista la barra de descanso.
              Keyboard.dismiss();
              onToggle(set.clientId);
            }}
          />
        </Pressable>
      ))}

      {current ? (
        <View style={styles.steppers}>
          {showKg ? (
            <Stepper
              label="Kg"
              stacked={stacked}
              value={formatNumber(current.weightKg ?? 0, 2)}
              onMinus={() => onStep(current.clientId, 'weightKg', -2.5)}
              onPlus={() => onStep(current.clientId, 'weightKg', 2.5)}
            />
          ) : null}
          {trackingType === 'time' ? (
            <Stepper
              label="Seg"
              value={String(current.durationSec ?? 0)}
              onMinus={() => onStep(current.clientId, 'durationSec', -5)}
              onPlus={() => onStep(current.clientId, 'durationSec', 5)}
            />
          ) : (
            <Stepper
              label="Reps"
              stacked={stacked}
              value={String(current.reps ?? 0)}
              onMinus={() => onStep(current.clientId, 'reps', -1)}
              onPlus={() => onStep(current.clientId, 'reps', 1)}
            />
          )}
        </View>
      ) : null}
    </View>
  );
}

type NumberCellProps = {
  value: number | null;
  /** Kilos: acepta coma y es un poco más ancha. */
  decimal?: boolean;
  highlighted: boolean;
  accessibilityLabel: string;
  onCommit: (value: number | null) => void;
};

/**
 * Celda editable. Mientras se escribe guarda el texto tal cual ("82,"); al terminar, el número.
 * Sin editar muestra el valor de afuera, así los steppers se ven al instante.
 */
function NumberCell({
  value,
  decimal = false,
  highlighted,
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
          placeholder="—"
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.fire}
          // La celda no crece con la letra del sistema: el número, hasta donde entra.
          maxFontSizeMultiplier={isLong ? 1 : 1.3}
          accessibilityLabel={accessibilityLabel}
          style={[
            decimal ? styles.colKg : styles.colReps,
            styles.input,
            highlighted && styles.inputCurrent,
            isLong && styles.inputLong,
          ]}
        />
      </View>
    </Pressable>
  );
}

function CheckButton({
  done,
  label,
  onPress,
}: {
  done: boolean;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={[styles.colCheck, styles.check, done && styles.checkDone]}
    >
      <Check
        color={done ? colors.onAccent : colors.textTertiary}
        size={iconSize.inline}
        strokeWidth={iconStroke.bold}
      />
    </Pressable>
  );
}

/** "KG − 82,5 +": ajuste rápido de un número. Con `stacked` la etiqueta va arriba. */
export function Stepper(props: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
  stacked?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const label = (
    <Text variant="label" tone="tertiary">
      {props.label}
    </Text>
  );
  const control = (
    <View style={styles.stepper}>
      {props.stacked ? null : label}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Bajar ${props.label.toLowerCase()}`}
        onPress={props.onMinus}
        style={styles.stepButton}
      >
        <Minus color={colors.text} size={iconSize.inline} />
      </Pressable>
      <Text variant="number" style={styles.stepValue}>
        {props.value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Subir ${props.label.toLowerCase()}`}
        onPress={props.onPlus}
        style={styles.stepButton}
      >
        <Plus color={colors.text} size={iconSize.inline} />
      </Pressable>
    </View>
  );
  if (!props.stacked) return control;
  return (
    <View style={styles.stepperStacked}>
      {label}
      {control}
    </View>
  );
}

// ─── ExerciseCard ───────────────────────────────────────────────────────────────

type ExerciseCardProps = {
  name: string;
  subtitle: string;
  /** Sin menú queda en modo lectura (detalle de una rutina). */
  onMenu?: () => void;
  /** Acciones propias en lugar del menú (editor de rutinas). */
  actions?: ReactNode;
  children?: ReactNode;
};

/** Ícono en tile, nombre, "Pecho · Ejercicio 2 de 5" y menú; adentro, fantasma y series. */
export function ExerciseCard({ name, subtitle, onMenu, actions, children }: ExerciseCardProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <IconTile icon={Dumbbell} />
        <View style={styles.flex}>
          <Text variant="cardTitle" numberOfLines={2}>
            {name}
          </Text>
          <Text variant="bodySm" tone="secondary">
            {subtitle}
          </Text>
        </View>
        {actions}
        {onMenu ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Opciones de ${name}`}
            onPress={onMenu}
            hitSlop={10}
          >
            <MoreHorizontal color={colors.textSecondary} size={iconSize.button} />
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  medium: { fontFamily: fonts.textMedium },
  strong: { fontFamily: fonts.textSemibold },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm + 2,
    paddingHorizontal: space.md,
    borderRadius: radius.tile,
    backgroundColor: colors.amberSurface,
  },
  ghostBeaten: { backgroundColor: colors.hotSurface, borderWidth: 1, borderColor: colors.fire },
  rest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    height: size.restBar,
    paddingLeft: space.lg + 1,
    paddingRight: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.control,
  },
  restTime: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  restAdd: {
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
  restSkip: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  table: { gap: space.sm },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingTop: space.xs,
    paddingRight: space.xs,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 44,
    paddingRight: space.xs,
    borderRadius: radius.tile,
  },
  currentRow: { backgroundColor: colors.hotSurface },
  colSet: { width: 40, textAlign: 'center' },
  colPrev: { flex: 1, textAlign: 'center' },
  colKg: { width: 62, textAlign: 'center' },
  colReps: { width: 54, textAlign: 'center' },
  colCheck: { width: 30, marginLeft: space.xs },
  pr: { width: 40, alignItems: 'center' },
  prTag: {
    paddingVertical: 2,
    paddingHorizontal: space.sm - 1,
    borderRadius: radius.pill,
    backgroundColor: colors.fire,
  },
  prText: { fontFamily: fonts.textBold },
  input: {
    height: 36,
    padding: 0,
    borderRadius: radius.input,
    backgroundColor: colors.cellEmpty,
    color: colors.text,
    fontFamily: type.number.fontFamily,
    fontSize: type.number.fontSize,
  },
  inputCurrent: { borderWidth: 1.5, borderColor: colors.fire, backgroundColor: colors.bg },
  inputLong: { fontSize: type.value.fontSize - 1 },
  check: {
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
    backgroundColor: colors.track,
  },
  checkDone: { backgroundColor: colors.fire },
  steppers: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: space.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  // Con más aire, en 360 pt de ancho el + de kg queda pegado al − de reps.
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  stepperStacked: { alignItems: 'center', gap: space.xs },
  stepButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
  stepValue: { minWidth: 52, textAlign: 'center' },
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md },
}));
