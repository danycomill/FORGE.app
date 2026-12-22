import { formatNumber, type PastSet, type TrackingType } from '@forge/shared';
import {
  Check,
  Dumbbell,
  Minus,
  MoreHorizontal,
  Plus,
  Timer,
  TrendingUp,
} from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, TextInput, useWindowDimensions, View } from 'react-native';

import { useSecondsUntil } from '@/lib/clock';
import { formatClock, parseDecimal } from '@/lib/labels';

import { ProgressBar } from './stats';
import { Text, useFitLabel } from './text';
import { radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Componentes de la pantalla 02 · Entreno en vivo (docs/16-design-system.md §5). */

// ─── GhostBanner ────────────────────────────────────────────────────────────────

/** Modo Fantasma: la mejor marca del ejercicio, o el aviso de que hoy la superaste. */
export function GhostBanner({ text, beaten = false }: { text: string; beaten?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.ghost, beaten && styles.ghostBeaten]}>
      <TrendingUp
        color={beaten ? colors.fire : colors.onAmber}
        size={size.iconSm}
        strokeWidth={2}
      />
      <Text variant="bodySm" tone={beaten ? 'fire' : 'onAmber'} style={styles.flex}>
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

/** "Descanso 1:24" con barra de progreso, "+15s" y saltar. */
export function RestBar({ endsAt, totalSec, onAdd, onSkip, onDone }: RestBarProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const remaining = useSecondsUntil(endsAt);

  useEffect(() => {
    if (remaining <= 0) onDone();
  }, [remaining, onDone]);

  return (
    <View style={styles.rest}>
      <View style={styles.restRow}>
        <Timer color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
        <Text variant="cardTitle" style={styles.flex}>
          Descanso {formatClock(remaining)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sumar 15 segundos"
          onPress={onAdd}
          style={styles.restChip}
        >
          <Text variant="bodySm" tone="fire">
            +15s
          </Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={8}>
          <Text variant="bodySm" tone="secondary">
            Saltar
          </Text>
        </Pressable>
      </View>
      <ProgressBar progress={totalSec > 0 ? 1 - remaining / totalSec : 1} />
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

type SetsTableProps = {
  trackingType: TrackingType;
  sets: readonly SetRow[];
  /** Series de la última vez, para la columna "Anterior". */
  previous: readonly PastSet[];
  onChange: (
    clientId: string,
    patch: Partial<Pick<SetRow, 'weightKg' | 'reps' | 'durationSec'>>,
  ) => void;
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
const INLINE_STEPPERS_MIN_WIDTH = 418;

/** SERIE · ANTERIOR · KG · REPS · ✓. La fila actual va resaltada y abajo tiene steppers rápidos. */
export function SetsTable({
  trackingType,
  sets,
  previous,
  onChange,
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
  const compact = showKg && width / fontScale < INLINE_STEPPERS_MIN_WIDTH;
  const colInput = [styles.colInput, compact && styles.colInputCompact];
  const valueLabel = trackingType === 'time' ? 'SEG' : 'REPS';

  return (
    <View style={styles.table}>
      <View style={styles.tableRow}>
        <Text variant="label" tone="tertiary" style={styles.colSet}>
          Serie
        </Text>
        <Text variant="label" tone="tertiary" style={styles.colPrev} {...fit}>
          Anterior
        </Text>
        {showKg ? (
          <Text variant="label" tone="tertiary" style={colInput}>
            Kg
          </Text>
        ) : null}
        <Text variant="label" tone="tertiary" style={colInput}>
          {valueLabel}
        </Text>
        <View style={styles.colCheck} />
      </View>

      {sets.map((set, index) => (
        <Pressable
          key={set.clientId}
          onLongPress={() => onLongPress(set.clientId, index)}
          delayLongPress={400}
          style={styles.tableRow}
        >
          <View style={[styles.colSet, styles.setNumber]}>
            <Text variant="number" tone={set.completed ? 'primary' : 'secondary'}>
              {index + 1}
            </Text>
            {set.isPR ? (
              <View style={styles.prTag}>
                <Text variant="label" tone="onAccent">
                  PR
                </Text>
              </View>
            ) : null}
          </View>
          <Text variant="bodySm" tone="tertiary" style={styles.colPrev} {...fit}>
            {pastLabel(trackingType, previous[index])}
          </Text>
          {showKg ? (
            <NumberCell
              value={set.weightKg}
              decimal
              compact={compact}
              highlighted={index === currentIndex}
              accessibilityLabel={`Kilos de la serie ${index + 1}`}
              onCommit={(weightKg) => onChange(set.clientId, { weightKg })}
            />
          ) : null}
          <NumberCell
            value={trackingType === 'time' ? set.durationSec : set.reps}
            compact={compact}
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
              stacked={compact}
              value={formatNumber(current.weightKg ?? 0, 2)}
              onMinus={() =>
                onChange(current.clientId, {
                  weightKg: Math.max(0, (current.weightKg ?? 0) - 2.5),
                })
              }
              onPlus={() =>
                onChange(current.clientId, {
                  weightKg: Math.min(1000, (current.weightKg ?? 0) + 2.5),
                })
              }
            />
          ) : null}
          {trackingType === 'time' ? (
            <Stepper
              label="Seg"
              value={String(current.durationSec ?? 0)}
              onMinus={() =>
                onChange(current.clientId, {
                  durationSec: Math.max(0, (current.durationSec ?? 0) - 5),
                })
              }
              onPlus={() =>
                onChange(current.clientId, { durationSec: (current.durationSec ?? 0) + 5 })
              }
            />
          ) : (
            <Stepper
              label="Reps"
              stacked={compact}
              value={String(current.reps ?? 0)}
              onMinus={() =>
                onChange(current.clientId, { reps: Math.max(0, (current.reps ?? 0) - 1) })
              }
              onPlus={() =>
                onChange(current.clientId, { reps: Math.min(1000, (current.reps ?? 0) + 1) })
              }
            />
          )}
        </View>
      ) : null}
    </View>
  );
}

type NumberCellProps = {
  value: number | null;
  decimal?: boolean;
  compact: boolean;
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
  compact,
  highlighted,
  accessibilityLabel,
  onCommit,
}: NumberCellProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const shown = value === null ? '' : decimal ? formatNumber(value, 2) : String(value);
  const [draft, setDraft] = useState<string | null>(null);

  // Guarda a medida que se escribe: así marcar ✓ con el teclado abierto ya usa el número nuevo.
  const onChangeText = (text: string) => {
    setDraft(text);
    const parsed = decimal
      ? parseDecimal(text)
      : text.trim() === ''
        ? null
        : Number.parseInt(text, 10);
    if (parsed !== null && Number.isNaN(parsed)) return;
    const next = parsed === null ? null : Math.min(1000, parsed);
    if (next !== value) onCommit(next);
  };

  return (
    <TextInput
      value={draft ?? shown}
      onChangeText={onChangeText}
      onFocus={() => setDraft(shown)}
      onBlur={() => setDraft(null)}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      returnKeyType="done"
      selectTextOnFocus
      placeholder="—"
      placeholderTextColor={colors.textTertiary}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.colInput,
        compact && styles.colInputCompact,
        styles.input,
        highlighted && styles.inputCurrent,
      ]}
    />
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
      hitSlop={6}
      style={[styles.colCheck, styles.check, done && styles.checkDone]}
    >
      <Check color={done ? colors.onAccent : colors.textTertiary} size={18} strokeWidth={3} />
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
        <Minus color={colors.text} size={size.iconSm} strokeWidth={2.5} />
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
        <Plus color={colors.text} size={size.iconSm} strokeWidth={2.5} />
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
        <View style={styles.iconTile}>
          <Dumbbell color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
        </View>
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
            <MoreHorizontal color={colors.textSecondary} size={size.icon} />
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  ghost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.input,
    backgroundColor: colors.amberSurface,
  },
  ghostBeaten: { backgroundColor: colors.hotSurface, borderWidth: 1, borderColor: colors.fire },
  rest: {
    gap: space.sm,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  restRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  restChip: {
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: colors.hotSurface,
  },
  table: { gap: space.sm },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 40 },
  colSet: { width: 44 },
  colPrev: { flex: 1 },
  colInput: { width: 68, textAlign: 'center' },
  // Le deja lugar a "82,5 × 10" en la columna ANTERIOR.
  colInputCompact: { width: 56 },
  colCheck: { width: 40 },
  setNumber: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  prTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radius.cell,
    backgroundColor: colors.fire,
  },
  input: {
    height: 40,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
    paddingVertical: 0,
  },
  inputCurrent: { borderColor: colors.fire },
  check: {
    height: 40,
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
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepperStacked: { alignItems: 'center', gap: space.xs },
  stepButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.track,
  },
  stepValue: { minWidth: 44, textAlign: 'center' },
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  iconTile: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
    backgroundColor: colors.hotSurface,
  },
}));
