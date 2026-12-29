import { formatKg, formatNumber, type UserStats } from '@forge/shared';
import { Flame, ShieldCheck } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Avatar } from './avatar';
import { Skeleton } from './feedback';
import { Pill } from './pill';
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
  /** Tiene una racha activa: el avatar lleva aro. */
  onFire: boolean;
  /** "Acero fundido". `undefined` mientras carga: va un bloque del mismo alto. `null`: no se sabe. */
  level: string | null | undefined;
};

/** El nombre, en grande; al costado, la foto con su aro. */
export function ProfileHeader({ name, uri, detail, onFire, level }: ProfileHeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text variant="title" accessibilityRole="header" numberOfLines={3}>
          {name}
        </Text>
        <Text tone="secondary">{detail}</Text>
        {level ? (
          <Pill icon={Flame} tone="hot" small label={level} />
        ) : level === undefined ? (
          <Skeleton width={122} height={26} round />
        ) : null}
      </View>
      <Avatar name={name} uri={uri} size={size.avatarProfile} ring={onFire} />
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

/** Entrenos · seguidores · siguiendo. */
export function ProfileCounters({ counters }: { counters: readonly Counter[] }) {
  const styles = useStyles();
  return (
    <View style={styles.counters}>
      {counters.map(({ value, label, onPress }) => {
        const content = (
          <>
            <Text variant="stat" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              {formatNumber(value)}
            </Text>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {label}
            </Text>
          </>
        );
        const name = `${formatNumber(value)} ${label}`;
        return onPress ? (
          <Touch
            key={label}
            accessibilityRole="button"
            accessibilityLabel={name}
            onPress={onPress}
            style={styles.counter}
          >
            {content}
          </Touch>
        ) : (
          <View key={label} accessible accessibilityLabel={name} style={styles.counter}>
            {content}
          </View>
        );
      })}
    </View>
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

/** El total, en grande, y debajo los tres básicos que lo suman. La marca más alta, encendida. */
export function RecordsWall({ records, hint }: RecordsWallProps) {
  const styles = useStyles();
  const best = Math.max(...LIFTS.map(({ key }) => records[key] ?? 0));

  return (
    <View style={styles.section}>
      <SectionHeader title="Muro de récords" />
      {records.totalKg === null ? null : (
        <View accessible style={styles.total}>
          <Text variant="timer" numberOfLines={1} adjustsFontSizeToFit>
            {formatNumber(records.totalKg, 2)}
            <Text variant="name" tone="secondary">
              {' kg'}
            </Text>
          </Text>
          <Text tone="secondary">
            {[
              'Total',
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
              <Text>{label}</Text>
              <Text
                variant="stat"
                tone={kg === null ? 'tertiary' : kg === best ? 'fire' : 'primary'}
              >
                {kg === null ? '—' : formatKg(kg)}
              </Text>
            </View>
          );
        })}
      </Rows>
      {hint ? (
        <Text variant="bodySm" tone="secondary">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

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
};

/** Un entreno terminado en la lista del perfil. */
export function WorkoutRow({ title, detail, value, records, verified }: WorkoutRowProps) {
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
        <Avatar name={name} uri={uri} />
        <View style={styles.rowText}>
          <Text variant="cardTitle" numberOfLines={1}>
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
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: space.lg },
  headerText: { flex: 1, gap: space.sm },
  counters: { flexDirection: 'row', gap: space.lg },
  counter: { flex: 1, minHeight: size.touch, justifyContent: 'center' },
  section: { gap: space.md },
  sectionHeader: {
    flexDirection: 'row',
    // Con letra grande el enlace no entra al lado del título: baja.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  total: { paddingBottom: space.sm },
  lift: {
    minHeight: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  workout: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
  },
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
  following: { backgroundColor: colors.control },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  personMain: {
    flex: 1,
    minHeight: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
}));
