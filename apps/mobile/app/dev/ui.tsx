import { addDays, formatKg, formatNumber, type CalendarDay } from '@forge/shared';
import { router } from 'expo-router';
import {
  Bell,
  Download,
  Flame,
  Inbox,
  Link,
  Play,
  Settings,
  Share,
  Snowflake,
  Trophy,
  X,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Avatar, AvatarStack } from '@/ui/avatar';
import { IconButton, LightButton, RoundButton } from '@/ui/buttons';
import { Card } from '@/ui/card';
import { DuelCard } from '@/ui/duel-card';
import { BottomSheet, EmptyState, Skeleton, Toast } from '@/ui/feedback';
import { LiveAvatars } from '@/ui/friends';
import { WeekStrip, YearHeatmap } from '@/ui/heatmaps';
import { Chip, LivePill, Pill } from '@/ui/pill';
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
import { Podium, RankingRow } from '@/ui/ranking';
import { RingGauge } from '@/ui/ring-gauge';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { ShareCard, shareTemplates, type ShareContent } from '@/ui/share-card';
import { ProgressBar, SegmentedProgress, StatTiles } from '@/ui/stats';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { ThemeSwitch } from '@/ui/theme-switch';

const FRIENDS = [
  { name: 'Ana Fit' },
  { name: 'Tomi Lifts' },
  { name: 'Sofi Run' },
  { name: 'Nico Power' },
  { name: 'Vale Strong' },
  { name: 'Juanjo' },
];

const SCOPES = [
  { value: 'friends', label: 'Amigos' },
  { value: 'city', label: 'Ciudad' },
  { value: 'country', label: 'País' },
  { value: 'world', label: 'Mundo' },
] as const;

/** La sesión del Figma 09. */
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

/** Datos de ejemplo del calendario: medio año con volumen que varía. */
const YEAR_END = '2026-11-27';
const YEAR = Array.from({ length: 180 }, (_, i): CalendarDay => ({
  date: addDays(YEAR_END, i - 179),
  state: ((i * 7) % 11) % 5 === 0 ? 'rest' : 'trained',
  volumeKg: (((i * 7) % 11) % 5) * 1000,
  sessions: 1,
}));

/** Catálogo del design system (T-04). Solo existe en desarrollo: `__DEV__` la protege en el layout. */
export default function DevUiScreen() {
  const styles = useStyles();
  const [scope, setScope] = useState<(typeof SCOPES)[number]['value']>('city');
  const [chip, setChip] = useState('Calor');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toast, setToast] = useState(false);
  const [ring, setRing] = useState(0.74);
  const [following, setFollowing] = useState(false);
  const [liked, setLiked] = useState(false);
  const [comment, setComment] = useState('');

  return (
    <View style={styles.root}>
      <Screen scroll withTabBar={false}>
        <ScreenHeader
          eyebrow="Solo desarrollo"
          title="Design system"
          right={<IconButton icon={X} accessibilityLabel="Cerrar" onPress={() => router.back()} />}
        />

        <Section title="Tema">
          <ThemeSwitch />
        </Section>

        <Section title="Texto">
          <Text variant="hero">47</Text>
          <Text variant="timer">48:12</Text>
          <Text variant="stat">{formatNumber(8420)}</Text>
          <Text variant="title">Ligas</Text>
          <Text variant="name">Daniel C.</Text>
          <Text variant="cardTitle">Press banca con barra</Text>
          <Text>Texto general del cuerpo, en Geist 15.</Text>
          <Text variant="bodySm" tone="secondary">
            SmartFit Belgrano · {formatKg(82.5)}
          </Text>
          <Text variant="label" tone="amber">
            Racha · Temporada 4
          </Text>
        </Section>

        <Section title="Botones">
          <PrimaryButton label="Empezar entreno" icon={Play} onPress={() => setToast(true)} />
          <LightButton label="Terminar y publicar" onPress={() => setSheetOpen(true)} />
          <PrimaryButton label="Deshabilitado" onPress={() => undefined} disabled />
          <View style={styles.row}>
            <IconButton
              icon={Bell}
              accessibilityLabel="Notificaciones"
              onPress={() => undefined}
              badge
            />
            <IconButton icon={Settings} accessibilityLabel="Ajustes" onPress={() => undefined} />
          </View>
        </Section>

        <Section title="Pills y chips">
          <View style={styles.wrap}>
            <Pill label="1.240° · Acero fundido · Titanio en 3 días" icon={Flame} tone="info" />
            <Pill label="4/5 meta" tone="muted" small />
            <Pill label="×2 escudos" icon={Snowflake} tone="ice" small />
            <Pill label="Publicada" tone="hot" />
            <Pill label="Top 1 % en Palermo" icon={Trophy} tone="gold" />
            <Pill label="Semana 47" />
          </View>
          <LivePill gym="Iron Club Palermo" />
          <View style={styles.wrap}>
            {['Calor', 'Recibo', 'Minimal', 'Foto + datos'].map((label) => (
              <Chip
                key={label}
                label={label}
                selected={chip === label}
                onPress={() => setChip(label)}
              />
            ))}
          </View>
          <SegmentedControl options={SCOPES} value={scope} onChange={setScope} />
        </Section>

        <Section title="Avatares">
          <View style={styles.row}>
            <Avatar name="Daniel Contreras" ring />
            <Avatar name="Martina Ríos" size={64} />
            <Avatar name="Juanjo" size={32} />
            <AvatarStack people={FRIENDS} />
          </View>
        </Section>

        <Section title="Anillo de racha">
          <RingGauge
            progress={ring}
            eyebrow="Racha"
            value="47"
            caption="días seguidos"
            fromLabel="Acero"
            toLabel="Titanio"
          />
          <View style={styles.row}>
            {[0, 0.17, 0.5, 0.74, 1].map((value) => (
              <Chip
                key={value}
                label={`${Math.round(value * 100)} %`}
                selected={ring === value}
                onPress={() => setRing(value)}
              />
            ))}
          </View>
        </Section>

        <Section title="Semana y calendario">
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
          <YearHeatmap title="312 entrenos en 2026" calendar={YEAR} today={YEAR_END} />
        </Section>

        <Section title="Perfil">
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
          <RecordsWall
            records={{
              squatKg: 140,
              benchKg: 100,
              deadliftKg: 180,
              totalKg: 420,
              cityTopPercent: 8,
            }}
          />
          <WorkoutRow
            title="Push"
            detail="Ayer · 48 min · 14 series"
            value={formatKg(8420)}
            records="2 récords"
            verified
          />
          <PersonRow
            name="Martina Ríos"
            detail="@marti · Iron Club Palermo"
            onPress={() => {}}
            action={
              <FollowButton
                name="Martina Ríos"
                following={following}
                onPress={() => setFollowing(!following)}
              />
            }
          />
        </Section>

        <Section title="Publicaciones">
          <LiveAvatars
            people={FRIENDS.map(({ name }) => ({ id: name, name }))}
            onPress={() => undefined}
          />
          <PostCard
            author={{ name: 'Ana Fit' }}
            detail="Entreno · hace 2 h · Iron Club Palermo"
            verified
            liked={liked}
            likesCount={liked ? 25 : 24}
            commentsCount={3}
            onAuthor={() => undefined}
            onLike={setLiked}
            onComments={() => undefined}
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
            onAuthor={() => undefined}
            onDelete={() => undefined}
          />
          <CommentInput
            value={comment}
            onChangeText={setComment}
            maxLength={500}
            onSend={() => setComment('')}
          />
        </Section>

        <Section title="Compartir">
          <View style={styles.row}>
            {shareTemplates.map(({ value }) => (
              <ShareCard key={value} template={value} content={STORY} width={160} />
            ))}
          </View>
          <View style={styles.row}>
            <RoundButton primary icon={Share} label="Compartir" onPress={() => undefined} />
            <RoundButton icon={Link} label="Copiar link" onPress={() => undefined} />
            <RoundButton busy icon={Download} label="Guardar" onPress={() => undefined} />
          </View>
        </Section>

        <Section title="Estadísticas y progreso">
          <StatTiles
            tiles={[
              { value: formatNumber(8420), label: 'kg volumen' },
              { value: '14', label: 'series' },
              { value: '2', label: 'récords', highlight: true },
            ]}
          />
          <ProgressBar progress={0.56} />
          <SegmentedProgress total={20} done={14} />
        </Section>

        <Section title="Ranking">
          <Podium
            top={[
              { name: 'Martina R.', value: formatNumber(32400) },
              { name: 'Tomi L.', value: formatNumber(29870) },
              { name: 'Ana F.', value: formatNumber(27150) },
            ]}
          />
          <RankingRow
            rank={4}
            name="Nico Power"
            subtitle="Iron Club Palermo"
            value={formatNumber(25010)}
            delta={-2}
          />
          <RankingRow
            rank={128}
            name="Daniel C."
            subtitle="SmartFit Belgrano"
            value={formatNumber(8420)}
            delta={14}
            mine
          />
        </Section>

        <Section title="Duelo">
          <DuelCard
            title="Flexiones · 60 s"
            timeLeft="Quedan 18 h"
            me={{ name: 'Daniel C.', score: 42 }}
            rival={{ name: 'Juanjo', score: 37 }}
            bet="el que pierde paga los batidos"
          />
        </Section>

        <Section title="Cards">
          <Card>
            <Text variant="cardTitle">Card normal</Text>
            <Text tone="secondary">Fondo `surface`, radio 20.</Text>
          </Card>
          <Card hot>
            <Text variant="cardTitle">Card caliente</Text>
            <Text tone="secondary">Borde naranja y fondo tostado.</Text>
          </Card>
        </Section>

        <Section title="Vacío y carga">
          <Card>
            <EmptyState
              icon={Inbox}
              title="Todavía no hay entrenos"
              message="Cuando termines tu primer entreno aparece aquí."
            />
          </Card>
          <View style={styles.row}>
            <Skeleton width={46} height={46} round />
            <View style={styles.flex}>
              <Skeleton width="70%" />
              <Skeleton width="40%" height={12} />
            </View>
          </View>
        </Section>
      </Screen>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="¿Terminar el entreno?"
      >
        <Text tone="secondary">Se publica en tu perfil con el volumen y los récords.</Text>
        <PrimaryButton label="Terminar y publicar" onPress={() => setSheetOpen(false)} />
      </BottomSheet>
      <Toast visible={toast} message="Récord nuevo: 85 kg × 6" onHide={() => setToast(false)} />
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  section: { gap: space.md, paddingTop: space.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  flex: { flex: 1, gap: space.sm },
}));
