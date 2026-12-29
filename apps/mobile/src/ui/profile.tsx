import { formatKg, formatNumber, type UserStats } from '@forge/shared';
import { ChevronRight, Flame, ShieldCheck } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Avatar } from './avatar';
import { Bar } from './bar';
import { Embers } from './embers';
import { Skeleton } from './feedback';
import { Forged } from './forged';
import { LoadedBar } from './loaded-bar';
import { Piece } from './piece';
import { Pill } from './pill';
import { Plate } from './plate';
import { Roll } from './roll';
import { Rows } from './rows';
import { Text } from './text';
import { iconSize, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Componentes del perfil (docs/16-design-system.md §6). */

// ─── ProfileHeader ──────────────────────────────────────────────────────────────

type ProfileHeaderProps = {
  name: string;
  uri?: string | null;
  /** "@dani · Iron Club Palermo". */
  detail: string;
  /** Los días de racha. `undefined` mientras carga o si no se sabe. */
  streakDays: number | undefined;
  /** Qué tan caliente está su pieza, de 0 a 1. */
  heat: number;
  /** "Acero fundido". `undefined` mientras carga: va un bloque del mismo alto. `null`: no se sabe. */
  level: string | null | undefined;
};

/** Del dibujo de la pieza: dónde queda el hueco y cuánto mide. */
const HOLE = { x: 0.49, y: 0.51, size: 0.44 };

/** Su cara, dentro de su propia pieza: qué tan encendida está cuenta cuánto entrena. */
export function ProfileHeader({ name, uri, detail, streakDays, heat, level }: ProfileHeaderProps) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const side = Math.min(width * 0.78, 330);
  const face = side * HOLE.size;
  return (
    <View style={styles.header}>
      <View style={[styles.medallion, { height: side * 0.86 }]}>
        <View
          style={{ width: side, height: side, marginTop: -side * 0.08, marginRight: -side * 0.1 }}
        >
          <View
            style={{
              position: 'absolute',
              left: side * HOLE.x - face / 2,
              top: side * HOLE.y - face / 2,
            }}
          >
            <Avatar name={name} uri={uri} size={face} />
          </View>
          <Piece heat={heat} size={side} />
          <View pointerEvents="none" style={styles.embers}>
            <Embers heat={heat} height={side * 0.8} />
          </View>
        </View>
        {streakDays !== undefined ? (
          <View accessible style={styles.streak}>
            <Roll value={formatNumber(streakDays)} variant="timer" />
            <Text variant="label" tone="secondary">
              {streakDays === 1 ? 'día de racha' : 'días de racha'}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.headerText}>
        <Text
          variant="big"
          accessibilityRole="header"
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {name}
        </Text>
        <Text tone="secondary">{detail}</Text>
        {level ? (
          <Pill icon={Flame} tone="hot" small label={level} />
        ) : level === undefined ? (
          <Skeleton width={122} height={26} round />
        ) : null}
      </View>
    </View>
  );
}

// ─── ProfileCounters ────────────────────────────────────────────────────────────

type Counter = {
  value: number;
  label: string;
  /** Abre la lista. Sin esto es solo un número. */
  onPress?: () => void;
};

/** Entrenos · seguidores · siguiendo, sobre una placa partida en tres. */
export function ProfileCounters({ counters }: { counters: readonly Counter[] }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Plate style={styles.counters}>
      {counters.map(({ value, label, onPress }, index) => {
        const content = (
          <>
            <Roll value={formatNumber(value)} />
            <View style={styles.counterLabel}>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {label}
              </Text>
              {onPress ? <ChevronRight color={colors.textTertiary} size={iconSize.pill} /> : null}
            </View>
          </>
        );
        const name = `${formatNumber(value)} ${label}`;
        const style = [styles.counter, index > 0 && styles.cut];
        return onPress ? (
          <Touch
            key={label}
            accessibilityRole="button"
            accessibilityLabel={name}
            onPress={onPress}
            style={style}
          >
            {content}
          </Touch>
        ) : (
          <View key={label} accessible accessibilityLabel={name} style={style}>
            {content}
          </View>
        );
      })}
    </Plate>
  );
}

// ─── SectionHeader ──────────────────────────────────────────────────────────────

/** Título de una sección, con un enlace a la derecha. */
export function SectionHeader({ title, right }: { title: string; right?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.sectionHeader}>
      <Text variant="name" accessibilityRole="header" style={styles.shrink}>
        {title}
      </Text>
      {right}
    </View>
  );
}

// ─── RecordsWall ────────────────────────────────────────────────────────────────

const LIFTS = [
  { key: 'squatKg', label: 'Sentadilla' },
  { key: 'benchKg', label: 'Banca' },
  { key: 'deadliftKg', label: 'Peso muerto' },
] as const;

type RecordsWallProps = {
  records: UserStats['recordsWall'];
  /** Qué falta para tener el total. */
  hint?: string;
};

/** El total, en grande, y cada básico con la barra cargada a su marca. La más alta, encendida. */
export function RecordsWall({ records, hint }: RecordsWallProps) {
  const styles = useStyles();
  const best = Math.max(...LIFTS.map(({ key }) => records[key] ?? 0));

  return (
    <Plate title="Muro de récords">
      <View pointerEvents="none" style={styles.medal}>
        <Forged name="medal" size={MEDAL} />
      </View>
      {records.totalKg === null ? null : (
        <View>
          <View accessible accessibilityLabel={formatKg(records.totalKg)} style={styles.total}>
            <Roll value={formatNumber(records.totalKg, 2)} variant="timer" />
            <Text variant="name" tone="secondary" style={styles.unit}>
              kg
            </Text>
          </View>
          <Text tone="secondary">
            {[
              'Total de los tres básicos',
              records.cityTopPercent === null ? null : `Top ${records.cityTopPercent}\u00A0%`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
      )}
      <Rows>
        {LIFTS.map(({ key, label }) => {
          const kg = records[key];
          return (
            <View
              key={key}
              accessible
              accessibilityLabel={`${label}: ${kg === null ? 'sin marca' : formatKg(kg)}`}
              style={styles.lift}
            >
              <View style={styles.rowText}>
                <Text variant="label" tone="secondary">
                  {label}
                </Text>
                <Text
                  variant="stat"
                  tone={kg === null ? 'tertiary' : kg === best ? 'fire' : 'primary'}
                >
                  {kg === null ? 'Sin marca' : formatKg(kg)}
                </Text>
              </View>
              {kg === null ? null : (
                <View style={styles.liftBar}>
                  <LoadedBar weightKg={kg} height={LIFT_BAR} hot={kg === best} />
                </View>
              )}
            </View>
          );
        })}
      </Rows>
      {hint ? (
        <Text variant="bodySm" tone="secondary">
          {hint}
        </Text>
      ) : null}
    </Plate>
  );
}

const MEDAL = 128;
const LIFT_BAR = 60;

// ─── WorkoutRow ─────────────────────────────────────────────────────────────────

type WorkoutRowProps = {
  title: string;
  /** "Ayer · 48 min · 14 series". */
  detail: string;
  /** "8.420 kg". */
  value: string;
  /** "2 récords". */
  records?: string;
  /** Con check-in en el gym. */
  verified: boolean;
  /** Cuántos kilos movió respecto del que más movió de la lista. */
  share: number;
  /** Su lugar en la lista. */
  order: number;
};

/** Un entreno terminado en la lista del perfil. */
export function WorkoutRow({
  title,
  detail,
  value,
  records,
  verified,
  share,
  order,
}: WorkoutRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View
      accessible
      accessibilityLabel={[title, detail, value, records, verified ? 'verificado' : null]
        .filter(Boolean)
        .join(', ')}
      style={styles.workout}
    >
      <View style={styles.workoutLine}>
        <View style={styles.rowText}>
          <View style={styles.titleRow}>
            <Text variant="cardTitle" numberOfLines={2} style={styles.shrink}>
              {title}
            </Text>
            {verified ? <ShieldCheck color={colors.live} size={iconSize.pill} /> : null}
          </View>
          <Text variant="bodySm" tone="secondary">
            {detail}
          </Text>
        </View>
        <View style={styles.workoutValue}>
          <Text variant="value">{value}</Text>
          {records ? (
            <Text variant="caption" tone="fire">
              {records}
            </Text>
          ) : null}
        </View>
      </View>
      <Bar share={share} order={order} height={5} cold={!records} />
    </View>
  );
}

// ─── FollowButton y PersonRow ───────────────────────────────────────────────────

type FollowButtonProps = {
  name: string;
  following: boolean;
  onPress: () => void;
};

/** "Seguir" lleno o "Siguiendo" callado. Ocupa lo mismo en los dos estados. */
export function FollowButton({ name, following, onPress }: FollowButtonProps) {
  const styles = useStyles();
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={following ? `Dejar de seguir a ${name}` : `Seguir a ${name}`}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      onPress={onPress}
      style={[styles.follow, following && styles.following]}
    >
      <Text variant="label" tone={following ? 'primary' : 'onCream'} numberOfLines={1}>
        {following ? 'Siguiendo' : 'Seguir'}
      </Text>
    </Touch>
  );
}

const PERSON_AVATAR = 54;

type PersonRowProps = {
  name: string;
  uri?: string | null;
  /** "@dani · Iron Club Palermo". */
  detail: string;
  onPress: () => void;
  /** El botón de seguir. */
  action?: ReactNode;
};

/** Una persona en una lista: tocarla abre su perfil. */
export function PersonRow({ name, uri, detail, onPress, action }: PersonRowProps) {
  const styles = useStyles();
  return (
    <View style={styles.person}>
      <Touch
        sink="row"
        accessibilityRole="button"
        accessibilityLabel={`Ver el perfil de ${name}`}
        onPress={onPress}
        style={styles.personMain}
      >
        <Avatar name={name} uri={uri} size={PERSON_AVATAR} />
        <View style={styles.rowText}>
          <Text variant="value" numberOfLines={1}>
            {name}
          </Text>
          <Text variant="bodySm" tone="secondary" numberOfLines={1}>
            {detail}
          </Text>
        </View>
      </Touch>
      {action}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  shrink: { flexShrink: 1 },
  header: { gap: space.sm },
  medallion: { alignItems: 'flex-end' },
  embers: { position: 'absolute', top: 0, height: '60%', left: '10%', right: '40%' },
  streak: { position: 'absolute', left: 0, bottom: 0 },
  headerText: { gap: space.sm },
  counters: { flexDirection: 'row', gap: 0, paddingHorizontal: 0, paddingVertical: space.md },
  counter: {
    flex: 1,
    minHeight: size.touch,
    justifyContent: 'center',
    paddingLeft: space.xl,
    paddingRight: space.xs,
  },
  cut: { borderLeftWidth: 1, borderLeftColor: colors.border },
  counterLabel: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sectionHeader: {
    flexDirection: 'row',
    // Con letra grande el enlace no entra al lado del título: baja.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  medal: { position: 'absolute', top: -space.md, right: -space.sm },
  total: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  unit: { paddingBottom: space.md },
  lift: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  liftBar: { flexDirection: 'row', justifyContent: 'flex-end' },
  workout: { gap: space.md, paddingVertical: space.lg },
  workoutLine: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowText: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  workoutValue: { alignItems: 'flex-end' },
  follow: {
    minWidth: 104,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.cream,
  },
  following: { borderWidth: 1, borderColor: colors.edge, backgroundColor: colors.control },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingBottom: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  personMain: {
    flex: 1,
    minHeight: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
}));
