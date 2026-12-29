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

/** Un ejemplo por variante. Si se suma una sin su ejemplo, TypeScript avisa. */
const samples: Record<TextVariant, string> = {
  hero: '47',
  big: '8.420',
  timer: '42:18',
  title: 'Social',
  name: 'Muro de récords',
  stat: formatNumber(8420),
  value: formatKg(5200),
  cardTitle: 'Press banca con barra',
  button: 'Empezar entreno',
  body: 'Texto general del cuerpo',
  bodySm: `SmartFit Belgrano · ${formatKg(82.5)}`,
  label: 'Ver más',
  caption: 'kg volumen',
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
      <PrimaryButton heat label="Empezar entreno" icon={Play} iconFill onPress={noop} />
      <PrimaryButton label="Mostrar un aviso" onPress={onToast} />
      <PrimaryButton busy label="En curso" onPress={noop} />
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
        <Pill label="×2 escudos" icon={Snowflake} tone="ice" small />
        <Pill label="Acero fundido" icon={Flame} tone="hot" small />
        <Pill label="Faltan 2" tone="live" small />
        <Pill label="Publicada" tone="live" />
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
        <Text variant="cardTitle">Card</Text>
        <Text tone="secondary">Solo para lo que flota sobre un mapa o una foto.</Text>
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
    borderRadius: radius.small,
    borderWidth: 1,
    borderColor: colors.border,
  },
}));
