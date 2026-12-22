import { formatKg, formatNumber, type UserStats } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { Dumbbell, Flame, ShieldCheck } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from './avatar';
import { Skeleton } from './feedback';
import { Pill } from './pill';
import { Text, useFitLabel } from './text';
import { fonts, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Componentes de la pantalla 08 · Perfil (docs/16-design-system.md §6). */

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

/** Avatar grande, nombre, @usuario · gym y nivel de metal. */
export function ProfileHeader({ name, uri, detail, onFire, level }: ProfileHeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.header}>
      <Avatar name={name} uri={uri} size={size.avatarProfile} ring={onFire} />
      <View style={styles.headerText}>
        <Text variant="name" accessibilityRole="header" numberOfLines={2}>
          {name}
        </Text>
        <Text variant="bodySm" tone="secondary" numberOfLines={2} style={styles.medium}>
          {detail}
        </Text>
        {level ? (
          <Pill icon={Flame} tone="level" small label={level} />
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

/** Entrenos · seguidores · siguiendo. */
export function ProfileCounters({ counters }: { counters: readonly Counter[] }) {
  const styles = useStyles();
  return (
    <View style={styles.counters}>
      {counters.map(({ value, label, onPress }) => (
        <Pressable
          key={label}
          accessible
          accessibilityRole={onPress ? 'button' : 'text'}
          accessibilityLabel={`${formatNumber(value)} ${label}`}
          disabled={!onPress}
          hitSlop={8}
          onPress={onPress}
          style={({ pressed }) => [styles.counter, pressed && styles.pressed]}
        >
          <Text variant="counter" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {formatNumber(value)}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// ─── SectionHeader ──────────────────────────────────────────────────────────────

/** Título de una sección del perfil, con una pastilla o un enlace a la derecha. */
export function SectionHeader({ title, right }: { title: string; right?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.sectionHeader}>
      <Text variant="sectionTitle" accessibilityRole="header" style={styles.shrink}>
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

/** Peso máximo en los tres básicos, el total y el puesto en la ciudad. La marca más alta, encendida. */
export function RecordsWall({ records, hint }: RecordsWallProps) {
  const { gradients } = useTheme();
  const styles = useStyles();
  const fit = useFitLabel();
  const best = Math.max(...LIFTS.map(({ key }) => records[key] ?? 0));
  const hottest = best > 0 ? LIFTS.find(({ key }) => records[key] === best)?.key : undefined;
  const total =
    records.totalKg === null
      ? null
      : [
          `Total ${formatKg(records.totalKg)}`,
          records.cityTopPercent === null ? null : `Top ${records.cityTopPercent}\u00A0%`,
        ]
          .filter(Boolean)
          .join(' · ');

  return (
    <View style={styles.section}>
      <SectionHeader
        title="Muro de récords"
        right={total ? <Pill tone="amber" small label={total} /> : undefined}
      />
      <View style={styles.lifts}>
        {LIFTS.map(({ key, label }) => {
          const kg = records[key];
          const value = kg === null ? '—' : formatNumber(kg, 2);
          const content = (
            <>
              <Text variant="caption" tone="secondary" {...fit}>
                {label}
              </Text>
              {/* "142,5" no entra al lado de "kg" ni en los teléfonos anchos. */}
              <Text
                variant="record"
                tone={kg === null ? 'tertiary' : 'primary'}
                numberOfLines={1}
                adjustsFontSizeToFit={fit.adjustsFontSizeToFit || value.length > 3}
                minimumFontScale={0.5}
              >
                {value}
                {kg === null ? null : (
                  <Text variant="bodySm" tone="secondary" style={styles.medium}>
                    {' kg'}
                  </Text>
                )}
              </Text>
            </>
          );
          return (
            <View
              key={key}
              accessible
              accessibilityLabel={`${label}: ${kg === null ? 'sin marca' : formatKg(kg)}`}
              style={styles.liftSlot}
            >
              {key === hottest ? (
                <LinearGradient colors={gradients.hotTile} style={[styles.lift, styles.liftHot]}>
                  {content}
                </LinearGradient>
              ) : (
                <View style={styles.lift}>{content}</View>
              )}
            </View>
          );
        })}
      </View>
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
      <View style={styles.tile}>
        <Dumbbell color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
      </View>
      <View style={styles.rowText}>
        <View style={styles.titleRow}>
          <Text variant="sectionTitle" numberOfLines={2} style={styles.shrink}>
            {title}
          </Text>
          {verified ? <ShieldCheck color={colors.live} size={size.iconSm} strokeWidth={2} /> : null}
        </View>
        <Text variant="bodySm" tone="secondary">
          {detail}
        </Text>
      </View>
      <View style={styles.workoutValue}>
        <Text variant="number">{value}</Text>
        {records ? (
          <Text variant="caption" tone="onAmber">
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

/** "Seguir" encendido o "Siguiendo" apagado. Ocupa lo mismo en los dos estados. */
export function FollowButton({ name, following, onPress }: FollowButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={following ? `Dejar de seguir a ${name}` : `Seguir a ${name}`}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.follow,
        following && styles.following,
        pressed && styles.pressed,
      ]}
    >
      <Text variant="rowTitle" tone={following ? 'primary' : 'onAccent'} numberOfLines={1}>
        {following ? 'Siguiendo' : 'Seguir'}
      </Text>
    </Pressable>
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver el perfil de ${name}`}
        onPress={onPress}
        style={({ pressed }) => [styles.personMain, pressed && styles.pressed]}
      >
        <Avatar name={name} uri={uri} />
        <View style={styles.rowText}>
          <Text variant="sectionTitle" numberOfLines={1}>
            {name}
          </Text>
          <Text variant="bodySm" tone="secondary" numberOfLines={1}>
            {detail}
          </Text>
        </View>
      </Pressable>
      {action}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  pressed: { opacity: 0.7 },
  shrink: { flexShrink: 1 },
  medium: { fontFamily: fonts.textMedium },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  headerText: { flex: 1, gap: space.xs },
  // Las columnas de los costados quedan apenas más afuera que las tarjetas, como en el Figma.
  counters: { flexDirection: 'row', marginHorizontal: -space.xs },
  counter: { flex: 1, alignItems: 'center' },
  section: { gap: space.sm + 2 },
  sectionHeader: {
    flexDirection: 'row',
    // Con letra grande la pastilla no entra al lado del título: baja.
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  lifts: { flexDirection: 'row', gap: space.sm },
  liftSlot: { flex: 1 },
  lift: {
    gap: space.xs,
    paddingVertical: space.md + 2,
    paddingHorizontal: space.md + 1,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  liftHot: { borderColor: colors.hotBorder },
  workout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tile: {
    width: size.iconButton,
    height: size.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
    backgroundColor: colors.hotSurface,
  },
  rowText: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  workoutValue: { alignItems: 'flex-end' },
  follow: {
    minWidth: 104,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.fire,
    backgroundColor: colors.fire,
  },
  following: { borderColor: colors.border, backgroundColor: colors.surfaceRaised },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  personMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
}));
