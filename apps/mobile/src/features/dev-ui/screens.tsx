import {
  addDays,
  formatKg,
  formatNumber,
  type CalendarDay,
  type LeaderboardMetric,
  type LeaderboardScope,
  type PastSet,
} from '@forge/shared';
import {
  ChevronDown,
  Download,
  Flame,
  Link,
  MoreHorizontal,
  Share,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { metricOptions, scopeOptions } from '@/lib/leaderboards';
import { IconButton, LightButton, RoundButton } from '@/ui/buttons';
import { Card } from '@/ui/card';
import { DuelCard } from '@/ui/duel-card';
import { FriendRow, FriendsCard, LiveAvatars } from '@/ui/friends';
import { WeekStrip, YearHeatmap } from '@/ui/heatmaps';
import { Chip, ChipRow, LivePill, Pill } from '@/ui/pill';
import {
  CommentInput,
  CommentRow,
  PostCard,
  PostRecord,
  PostRecords,
  PostSkeleton,
  PostStats,
} from '@/ui/post';
import { PrimaryButton } from '@/ui/primary-button';
import {
  FollowButton,
  PersonRow,
  ProfileCounters,
  ProfileHeader,
  RecordsWall,
  WorkoutRow,
} from '@/ui/profile';
import { MyRankingRow, Podium, RankingRow, RankingSkeleton } from '@/ui/ranking';
import { RingGauge } from '@/ui/ring-gauge';
import { RoutineCard } from '@/ui/routine';
import { SeasonBanner } from '@/ui/season-banner';
import { SegmentedControl } from '@/ui/segmented-control';
import { ShareCard, shareTemplates, type ShareContent } from '@/ui/share-card';
import { ProgressBar, SegmentedProgress, StatTiles } from '@/ui/stats';
import { TabBarPill, TabGlyph } from '@/ui/tab-bar';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { ExerciseCard, GhostBanner, RestBar, SetsTable, type SetRow } from '@/ui/workout';

import { Section } from './section';

/** Los componentes de cada pantalla del Figma, con sus mismos datos, para compararlos lado a lado. */

const noop = () => undefined;

// ─── 01 · Forja ─────────────────────────────────────────────────────────────────

const TRAINING_NOW = ['Sofi Pérez', 'Mateo Gil', 'Lucía Paz', 'Juan Toro'].map((name) => ({
  name,
}));

const TABS = [
  { key: 'forja', label: 'Forja', icon: Flame },
  { key: 'ligas', label: 'Ligas', icon: Trophy },
  { key: 'arena', label: 'Arena', icon: Swords },
  { key: 'social', label: 'Social', icon: Users },
] as const;

export function ForjaSection() {
  const styles = useStyles();
  const [ring, setRing] = useState(0.74);
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('forja');

  return (
    <Section title="01 · Forja">
      <RingGauge
        progress={ring}
        eyebrow="Racha"
        value="47"
        caption="días seguidos"
        fromLabel="Acero"
        toLabel="Titanio"
      />
      <View style={styles.centered}>
        {[0, 0.17, 0.5, 0.74, 1].map((value) => (
          <Chip
            key={value}
            label={`${Math.round(value * 100)} %`}
            selected={ring === value}
            onPress={() => setRing(value)}
          />
        ))}
      </View>
      <View style={styles.centered}>
        <Pill label="1.240° · Acero fundido · Titanio en 3 días" icon={Flame} tone="info" />
      </View>
      <WeekStrip
        todayIndex={4}
        goal={{ done: 4, target: 5 }}
        shields={2}
        days={[
          { kind: 'trained', intensity: 1 },
          { kind: 'trained', intensity: 2 },
          { kind: 'frozen' },
          { kind: 'trained', intensity: 3 },
          { kind: 'today' },
          { kind: 'empty' },
          { kind: 'empty' },
        ]}
      />
      <PrimaryButton label="Empezar entreno" icon={Zap} iconFill onPress={noop} />
      <FriendsCard
        people={TRAINING_NOW}
        title="4 amigos entrenando ahora"
        detail="Sofi va por su 3ª serie de sentadilla"
        onPress={noop}
      />
      <TabBarPill
        tabs={TABS.map(({ key, label, icon }) => ({
          key,
          label,
          icon: <TabGlyph icon={icon} focused={key === tab} />,
          focused: key === tab,
          onPress: () => setTab(key),
        }))}
        onPressCreate={noop}
      />
    </Section>
  );
}

// ─── 02 · Entreno en vivo ───────────────────────────────────────────────────────

const past = (weightKg: number, reps: number): PastSet => ({ weightKg, reps, durationSec: null });
const LAST_TIME = [past(60, 10), past(77.5, 8), past(80, 6), past(80, 6)];

const set = (id: number, patch: Partial<SetRow> = {}): SetRow => ({
  clientId: String(id),
  weightKg: null,
  reps: null,
  durationSec: null,
  completed: false,
  isPR: false,
  ...patch,
});
const SETS = [
  set(1, { weightKg: 60, reps: 10, completed: true }),
  set(2, { weightKg: 80, reps: 8, completed: true, isPR: true }),
  set(3, { weightKg: 82.5, reps: 6 }),
  set(4),
];

export function EntrenoSection() {
  const styles = useStyles();
  const [sets, setSets] = useState<readonly SetRow[]>(SETS);
  const patch = (clientId: string, change: (row: SetRow) => Partial<SetRow>) =>
    setSets((rows) =>
      rows.map((row) => (row.clientId === clientId ? { ...row, ...change(row) } : row)),
    );

  return (
    <Section title="02 · Entreno en vivo">
      <View style={styles.between}>
        <IconButton icon={ChevronDown} accessibilityLabel="Minimizar" onPress={noop} />
        <LivePill gym="Iron Club Palermo" />
        <IconButton icon={MoreHorizontal} accessibilityLabel="Opciones" onPress={noop} />
      </View>
      <Text variant="timer" style={styles.center}>
        48:12
      </Text>
      <StatTiles
        tiles={[
          { value: formatNumber(8420), label: 'kg volumen' },
          { value: '14', label: 'series' },
          { value: '2', label: 'récords', highlight: true },
        ]}
      />
      <ExerciseCard name="Press banca con barra" subtitle="Pecho · Ejercicio 2 de 5" onMenu={noop}>
        <GhostBanner text="Fantasma: tu mejor marca es 82,5 kg × 6. Hoy puedes superarla." />
        <SetsTable
          trackingType="weight_reps"
          sets={sets}
          previous={LAST_TIME}
          onChange={(id, change) => patch(id, () => change)}
          onStep={(id, field, by) => patch(id, (row) => ({ [field]: (row[field] ?? 0) + by }))}
          onToggle={(id) => patch(id, (row) => ({ completed: !row.completed }))}
          onLongPress={noop}
        />
      </ExerciseCard>
      <GhostBanner beaten text="¡Superaste tu marca! Es un récord nuevo." />
      <SampleRest />
      <LightButton label="Terminar y publicar" onPress={noop} />
    </Section>
  );
}

const newRest = () => ({ endsAt: Date.now() + 84_000, totalSec: 240 });

/** Un descanso que vuelve a empezar cuando termina o se salta. */
function SampleRest() {
  const [rest, setRest] = useState(newRest);
  const restart = useCallback(() => setRest(newRest()), []);
  return (
    <RestBar
      endsAt={new Date(rest.endsAt).toISOString()}
      totalSec={rest.totalSec}
      onAdd={() => setRest((now) => ({ ...now, endsAt: now.endsAt + 15_000 }))}
      onSkip={restart}
      onDone={restart}
    />
  );
}

// ─── 03 · Ligas ─────────────────────────────────────────────────────────────────

export function LigasSection() {
  const styles = useStyles();
  const [metric, setMetric] = useState<LeaderboardMetric>('streak');
  const [scope, setScope] = useState<LeaderboardScope>('city');
  const me = { name: 'Daniel C.', value: '47 días', onPress: noop };

  return (
    <Section title="03 · Ligas">
      <SeasonBanner
        title="Temporada 4 · Verano"
        message="Top 100 de tu ciudad gana la insignia Obsidiana"
        daysLeft={12}
      />
      <ChipRow options={metricOptions} value={metric} onChange={setMetric} />
      <SegmentedControl options={scopeOptions} value={scope} onChange={setScope} />
      <Podium
        top={[
          { rank: 1, name: 'Valen R.', value: '301 días', onPress: noop },
          { rank: 2, name: 'Mateo G.', value: '214 días', onPress: noop },
          { rank: 3, name: 'Lucía P.', value: '198 días', onPress: noop },
        ]}
      />
      <View style={styles.ranking}>
        <RankingRow
          rank={4}
          name="Tomás B."
          subtitle="SmartFit Belgrano"
          value="187 días"
          delta={2}
          onPress={noop}
        />
        <RankingRow
          rank={5}
          name="Camila S."
          subtitle="Iron Club Palermo"
          value="176 días"
          delta={-1}
          onPress={noop}
        />
        <RankingRow {...me} rank={12} subtitle="Iron Club Palermo" delta={null} mine />
      </View>
      <MyRankingRow {...me} rank={128} subtitle="Iron Club Palermo" delta={14} />
      <MyRankingRow {...me} rank={131} subtitle="Iron Club Palermo" delta={-3} />
      <MyRankingRow {...me} rank={9} subtitle="Iron Club Palermo" delta={null} />
      <Podium
        top={[
          { rank: 1, name: 'Camila S.', value: '100 kg', onPress: noop },
          { rank: 1, name: 'Tomás B.', value: '100 kg', onPress: noop },
        ]}
      />
      <RankingSkeleton />
    </Section>
  );
}

// ─── 04 · Duelos ────────────────────────────────────────────────────────────────

export function DuelosSection() {
  const styles = useStyles();
  return (
    <Section title="04 · Duelos y retos">
      <DuelCard
        title="Volumen semanal"
        timeLeft="Quedan 2 días"
        me={{ name: 'Tú', score: 32400 }}
        rival={{ name: 'Mateo', score: 29880 }}
        bet="el que pierde paga los batidos"
      />
      <DuelCard
        title="Flexiones · 60 s"
        me={{ name: 'Daniel C.', score: 42, winner: true }}
        rival={{ name: 'Juanjo', score: 37 }}
      />
      <Card>
        <View style={styles.between}>
          <View>
            <Text variant="sectionTitle">Reto grupal de la semana</Text>
            <Text variant="bodySm" tone="secondary">
              20 entrenos entre todos
            </Text>
          </View>
          <Text variant="counter" tone="amber">
            14/20
          </Text>
        </View>
        <SegmentedProgress total={20} done={14} />
      </Card>
    </Section>
  );
}

// ─── 08 · Perfil ────────────────────────────────────────────────────────────────

/** Datos de ejemplo del calendario: medio año con volumen que varía. */
const YEAR_END = '2026-11-27';
const YEAR = Array.from({ length: 180 }, (_, i): CalendarDay => ({
  date: addDays(YEAR_END, i - 179),
  state: ((i * 7) % 11) % 5 === 0 ? 'rest' : 'trained',
  volumeKg: (((i * 7) % 11) % 5) * 1000,
  sessions: 1,
}));

const MUSCLES = [
  { name: 'Piernas', share: 0.91 },
  { name: 'Pecho', share: 0.82 },
];

export function PerfilSection() {
  const styles = useStyles();
  const [following, setFollowing] = useState(false);

  return (
    <Section title="08 · Perfil">
      <ProfileHeader
        name="Daniel C."
        detail="@dani · Iron Club Palermo"
        level="Acero fundido"
        onFire
      />
      <ProfileCounters
        counters={[
          { value: 312, label: 'entrenos' },
          { value: 1284, label: 'seguidores' },
          { value: 210, label: 'siguiendo' },
        ]}
      />
      <YearHeatmap title="312 entrenos en 2026" calendar={YEAR} today={YEAR_END} />
      <RecordsWall
        records={{
          squatKg: 140,
          benchKg: 100,
          deadliftKg: 180,
          totalKg: 420,
          cityTopPercent: 8,
        }}
      />
      <Card>
        <Text variant="sectionTitle">Balance muscular · 30 días</Text>
        {MUSCLES.map(({ name, share }) => (
          <View key={name} style={styles.row}>
            <Text variant="bodySm" tone="secondary" style={styles.muscle}>
              {name}
            </Text>
            <View style={styles.flex}>
              <ProgressBar progress={share} />
            </View>
            <Text variant="bodySm">{Math.round(share * 100)} %</Text>
          </View>
        ))}
      </Card>
      <WorkoutRow
        title="Push"
        detail="Ayer · 48 min · 14 series"
        value={formatKg(8420)}
        records="2 récords"
        verified
      />
      <RoutineCard
        title="Push · Pecho, hombro y tríceps"
        subtitle="5 ejercicios · Publicada · 3 copias"
        onPress={noop}
        onStart={noop}
      />
      <PersonRow
        name="Martina Ríos"
        detail="@marti · Iron Club Palermo"
        onPress={noop}
        action={
          <FollowButton
            name="Martina Ríos"
            following={following}
            onPress={() => setFollowing(!following)}
          />
        }
      />
    </Section>
  );
}

// ─── 09 · Compartir ─────────────────────────────────────────────────────────────

const STORY: ShareContent = {
  session: 'Sesión #312',
  day: 'viernes 27 nov',
  title: 'Push day',
  detail: '1 h 12 min · Iron Club',
  hero: { value: '8.420', label: 'kg levantados' },
  total: '8.420 kg',
  exercises: [
    { name: 'Press banca', isPR: true, best: '82,5 kg × 6', sets: '4 series', total: '2.240 kg' },
    {
      name: 'Press inclinado',
      isPR: false,
      best: '28 kg × 10',
      sets: '4 series',
      total: '2.180 kg',
    },
    { name: 'Fondos', isPR: true, best: '+10 kg × 12', sets: '4 series', total: '420 kg' },
    {
      name: 'Extensión polea',
      isPR: false,
      best: '35 kg × 12',
      sets: '4 series',
      total: '3.580 kg',
    },
  ].map((exercise) => ({ ...exercise, id: exercise.name })),
  streak: '47 días de racha',
  username: '@dani',
};

export function CompartirSection() {
  const styles = useStyles();
  const [template, setTemplate] = useState('Calor');
  return (
    <Section title="09 · Compartir">
      <View style={styles.row}>
        {shareTemplates.map(({ value }) => (
          <ShareCard key={value} template={value} content={STORY} width={160} />
        ))}
      </View>
      <View style={styles.wrap}>
        {['Calor', 'Recibo', 'Minimal', 'Foto + datos'].map((label) => (
          <Chip
            key={label}
            label={label}
            selected={template === label}
            onPress={() => setTemplate(label)}
          />
        ))}
      </View>
      <View style={styles.row}>
        <RoundButton primary icon={Share} label="Compartir" onPress={noop} />
        <RoundButton icon={Link} label="Copiar link" onPress={noop} />
        <RoundButton busy icon={Download} label="Guardar" onPress={noop} />
      </View>
    </Section>
  );
}

// ─── Social ─────────────────────────────────────────────────────────────────────

const PEOPLE = [
  'Ana Fit',
  'Tomi Lifts',
  'Sofi Run',
  'Nico Power',
  'Vale Strong',
  'Juanjo Ríos',
].map((name) => ({ id: name, name }));

export function SocialSection() {
  const [liked, setLiked] = useState(false);
  const [comment, setComment] = useState('');
  return (
    <Section title="Social">
      <LiveAvatars people={PEOPLE} onPress={noop} />
      <FriendRow
        name="Sofi Run"
        detail="Hace 24 min · Iron Club Palermo"
        lastSet="Sentadilla: 80 kg × 6"
        onPress={noop}
      />
      <PostCard
        author={{ name: 'Ana Fit' }}
        detail="Entreno · hace 2 h · Iron Club Palermo"
        verified
        liked={liked}
        likesCount={liked ? 25 : 24}
        commentsCount={3}
        onAuthor={noop}
        onLike={setLiked}
        onComments={noop}
        onShare={noop}
      >
        <Text variant="cardTitle">Push Day</Text>
        <PostStats
          stats={[
            { value: formatKg(8420), label: 'volumen' },
            { value: '58 min', label: 'tiempo' },
            { value: '16', label: 'series' },
          ]}
        />
        <PostRecords
          records={[
            { name: 'Press de banca', value: formatKg(102.5) },
            { name: 'Press militar', value: formatKg(60) },
          ]}
          more={2}
        />
      </PostCard>
      <PostRecord exercise="Flexiones" label="Reps con cámara" value="47 reps" />
      <PostSkeleton />
      <CommentRow
        author={{ name: 'Sofi Run' }}
        text="¡Qué banca, Ana!"
        when="Hace 5 min"
        onAuthor={noop}
        onDelete={noop}
      />
      <CommentInput
        value={comment}
        onChangeText={setComment}
        maxLength={500}
        onPickPhoto={noop}
        onRemovePhoto={noop}
        onSend={() => setComment('')}
      />
    </Section>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  centered: { flexDirection: 'row', justifyContent: 'center', gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  center: { textAlign: 'center' },
  flex: { flex: 1 },
  ranking: { gap: space.xs },
  muscle: { width: 68 },
}));
