import { formatKg, formatNumber } from '@forge/shared';
import {
  Bell,
  Dumbbell,
  Flame,
  Inbox,
  Play,
  Settings,
  Snowflake,
  Trophy,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, View } from 'react-native';

import { Avatar, AvatarStack } from '@/ui/avatar';
import { BackLink } from '@/ui/back-link';
import { IconButton, LightButton, TextLink } from '@/ui/buttons';
import { Card } from '@/ui/card';
import { EmptyState, Retry, Skeleton } from '@/ui/feedback';
import { GoalPicker } from '@/ui/goal-picker';
import { IconTile } from '@/ui/icon-tile';
import { Pill } from '@/ui/pill';
import { PrimaryButton } from '@/ui/primary-button';
import { ProgressBar } from '@/ui/stats';
import { Text, type TextVariant } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { radius, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

import icon from '../../../assets/images/icon.png';

import { Section } from './section';

/** Las piezas sueltas del catálogo: colores, letra, botones, campos y avisos. */

const noop = () => undefined;

const PEOPLE = [
  'Ana Fit',
  'Tomi Lifts',
  'Sofi Run',
  'Nico Power',
  'Vale Strong',
  'Juanjo Ríos',
].map((name) => ({ name }));

export function ColorsSection() {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Section title="Colores">
      <View style={styles.swatches}>
        {Object.entries(colors).map(([name, value]) => (
          <View key={name} style={styles.swatch}>
            <View style={[styles.swatchColor, { backgroundColor: value }]} />
            <Text variant="tab" tone="secondary" numberOfLines={1}>
              {name}
            </Text>
          </View>
        ))}
      </View>
    </Section>
  );
}

/** Un ejemplo del Figma por variante. Si se suma una sin su ejemplo, TypeScript avisa. */
const samples: Record<TextVariant, string> = {
  hero: '47',
  wordmark: 'FORGE',
  timer: '42:18',
  place: '312',
  title: 'Ligas',
  score: formatNumber(8240),
  logo: 'FORGE',
  record: '140',
  name: 'Daniel C.',
  titleSm: 'Comparte tu sesión',
  stat: formatNumber(8420),
  counter: '1:24',
  number: '82,5',
  value: formatKg(5200),
  cardTitle: 'Press banca con barra',
  button: 'Empezar entreno',
  sectionTitle: 'Muro de récords',
  body: 'Texto general del cuerpo',
  rowTitle: '4 amigos entrenando ahora',
  bodySm: `SmartFit Belgrano · ${formatKg(82.5)}`,
  caption: 'kg volumen',
  label: 'Temporada 4 · 12 días',
  eyebrow: 'Racha',
  tab: 'Forja',
};

export function TypeSection() {
  const styles = useStyles();
  return (
    <Section title="Texto">
      {(Object.keys(samples) as TextVariant[]).map((variant) => (
        <View key={variant} style={styles.sample}>
          <Text variant={variant}>{samples[variant]}</Text>
          <Text variant="caption" tone="tertiary">
            {variant} · {formatNumber(type[variant].fontSize, 1)}/{type[variant].lineHeight}
          </Text>
        </View>
      ))}
    </Section>
  );
}

type ButtonsSectionProps = { onToast: () => void; onError: () => void; onSheet: () => void };

export function ButtonsSection({ onToast, onError, onSheet }: ButtonsSectionProps) {
  const styles = useStyles();
  return (
    <Section title="Botones y avisos">
      <PrimaryButton label="Mostrar un aviso" icon={Play} onPress={onToast} />
      <LightButton label="Abrir la hoja inferior" onPress={onSheet} />
      <PrimaryButton label="Deshabilitado" icon={Play} onPress={noop} disabled />
      <LightButton label="Deshabilitado" onPress={noop} disabled />
      <View style={styles.row}>
        <IconButton icon={Bell} accessibilityLabel="Notificaciones" onPress={noop} badge />
        <IconButton icon={Settings} accessibilityLabel="Ajustes" onPress={noop} />
        <IconTile icon={Dumbbell} />
        <IconTile icon={Trophy} hot />
        <TextLink label="Mostrar un error" onPress={onError} />
      </View>
      <BackLink />
    </Section>
  );
}

export function PiecesSection() {
  const styles = useStyles();
  return (
    <Section title="Pastillas, avatares y tarjetas">
      <View style={styles.wrap}>
        <Pill label="4/5 meta" tone="muted" small />
        <Pill label="×2 escudos" icon={Snowflake} tone="ice" small />
        <Pill label="Acero fundido" icon={Flame} tone="level" small />
        <Pill label="Total 420 kg · Top 8 %" tone="amber" small />
        <Pill label="Top 1 % en Palermo" icon={Trophy} tone="gold" small />
        <Pill label="Faltan 2" tone="live" small />
        <Pill label="Publicada" tone="hot" />
        <Pill label="Privada" />
      </View>
      <View style={styles.row}>
        <Avatar name="Daniel Contreras" ring />
        <Avatar name="Martina Ríos" size={60} ring />
        <Avatar name="Con foto" uri={Image.resolveAssetSource(icon)?.uri} ring />
        <AvatarStack people={PEOPLE} />
      </View>
      <ProgressBar progress={0.56} />
      <ProgressBar progress={0.56} tone="live" />
      <ProgressBar progress={0.56} tone="ice" />
      <ProgressBar progress={0.56} tone="amber" thin />
      <Card>
        <Text variant="cardTitle">Card normal</Text>
        <Text tone="secondary">Fondo `surface`, radio 24.</Text>
      </Card>
      <Card hot>
        <Text variant="cardTitle">Card caliente</Text>
        <Text tone="onHot">Borde naranja y fondo tostado.</Text>
      </Card>
    </Section>
  );
}

export function FieldsSection() {
  const [name, setName] = useState('');
  const [goal, setGoal] = useState(4);
  return (
    <Section title="Campos">
      <TextField
        label="Nombre"
        placeholder="Cómo te ven los demás"
        hint="Lo puedes cambiar después."
        value={name}
        onChangeText={setName}
      />
      <TextField label="Usuario" defaultValue="dani" error="Ese usuario ya existe." />
      <GoalPicker value={goal} onChange={setGoal} />
    </Section>
  );
}

export function StatesSection() {
  const styles = useStyles();
  return (
    <Section title="Vacío, error y carga">
      <Card>
        <EmptyState
          icon={Inbox}
          title="Todavía no hay entrenos"
          message="Cuando termines tu primer entreno aparece aquí."
        />
      </Card>
      <Retry message="No pudimos cargar tus récords." loading={false} onPress={noop} />
      <View style={styles.row}>
        <Skeleton width={46} height={46} round />
        <View style={styles.lines}>
          <Skeleton width="70%" />
          <Skeleton width="40%" height={12} />
        </View>
      </View>
    </Section>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  lines: { flex: 1, gap: space.sm },
  sample: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: space.md,
  },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  swatch: { width: 84, gap: space.xs },
  swatchColor: {
    height: 32,
    borderRadius: radius.cell,
    borderWidth: 1,
    borderColor: colors.border,
  },
}));
