import { formatDay, formatKg, formatNumber, weeklyChange, type WeightEntry } from '@forge/shared';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { say } from '@/features/food/draft';
import { UndoBar } from '@/features/food/undo-bar';
import { useToday } from '@/lib/clock';
import { logWeight, removeWeight, useFood } from '@/lib/food';
import { parseDecimal } from '@/lib/labels';
import { useSession } from '@/lib/session';
import { useUpdateMe } from '@/lib/users';
import { BackLink } from '@/ui/back-link';
import { TextLink } from '@/ui/buttons';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Rows } from '@/ui/rows';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

const isWeight = (kg: number | null): kg is number => kg !== null && kg >= 20 && kg <= 400;
/** Los que se listan: el resto se ve en la línea. */
const LISTED = 14;

/** Tu peso: el de hoy, la línea y cuánto cambia por semana. */
export default function PesoScreen() {
  const styles = useStyles();
  const today = useToday();
  const weights = useFood((s) => s.weights);
  const profile = useFood((s) => s.profile);
  const accountKg = useSession((s) => s.user?.bodyweightKg);
  const updateMe = useUpdateMe();
  const [text, setText] = useState('');
  const kg = parseDecimal(text);
  const last = weights.at(-1);
  const change = weeklyChange(weights);

  const save = () => {
    if (!isWeight(kg)) return;
    logWeight(today, kg);
    if (kg !== accountKg) updateMe.mutate({ bodyweightKg: kg });
    setText('');
  };

  return (
    <View style={styles.flex}>
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader title="Tu peso" />
        <Plate>
          {last ? (
            <>
              <View>
                <View style={styles.now}>
                  <Roll value={formatNumber(last.kg, 1)} variant="timer" />
                  <Text variant="cardTitle" tone="secondary">
                    kg
                  </Text>
                </View>
                <Text variant="bodySm" tone="secondary">
                  {change === null
                    ? 'Con tres pesos en dos semanas vas a ver tu ritmo.'
                    : Math.abs(change) < 0.05
                      ? 'Te mantienes estable.'
                      : `${change > 0 ? 'Subes' : 'Bajas'} ${formatNumber(Math.abs(change), 2)} kg por semana.`}
                </Text>
              </View>
              {weights.length > 1 ? (
                <WeightLine weights={weights} target={profile?.targetKg ?? null} />
              ) : null}
            </>
          ) : (
            <Text tone="secondary">
              Pésate siempre a la misma hora: así la línea dice la verdad.
            </Text>
          )}
        </Plate>
        <TextField
          label="Hoy pesas (kg)"
          placeholder={last ? formatNumber(last.kg, 1) : '70'}
          keyboardType="decimal-pad"
          maxLength={5}
          value={text}
          onChangeText={setText}
        />
        <PrimaryButton label="Anotar" disabled={!isWeight(kg)} onPress={save} />
        {weights.length > 0 ? (
          <Rows>
            {weights
              .slice(-LISTED)
              .reverse()
              .map(({ date, kg: value }) => (
                <View key={date} style={styles.row}>
                  <Text variant="cardTitle" style={styles.flex}>
                    {formatKg(value)}
                  </Text>
                  <Text variant="bodySm" tone="secondary">
                    {date === today ? 'Hoy' : formatDay(new Date(`${date}T12:00:00`))}
                  </Text>
                  <TextLink
                    label="Quitar"
                    accessibilityLabel={`Quitar ${formatKg(value)}`}
                    onPress={() => {
                      removeWeight(date);
                      say(`Quitaste ${formatKg(value)}`, () => logWeight(date, value));
                    }}
                  />
                </View>
              ))}
          </Rows>
        ) : null}
      </Screen>
      <UndoBar />
    </View>
  );
}

const HEIGHT = 150;
const PAD = 10;

/** El peso en el tiempo, con el objetivo cruzado si lo hay. */
function WeightLine({
  weights,
  target,
}: {
  weights: readonly WeightEntry[];
  target: number | null;
}) {
  const { colors } = useTheme();
  const width = useWindowDimensions().width - space.xl * 4;
  const times = weights.map(({ date }) => Date.parse(date));
  const values = [...weights.map(({ kg }) => kg), ...(target ? [target] : [])];
  // Con menos de 2 kg de alto, medio kilo de agua parecería un derrumbe.
  const middle = (Math.max(...values) + Math.min(...values)) / 2;
  const half = Math.max(1, (Math.max(...values) - Math.min(...values)) / 2);
  const from = times[0] ?? 0;
  const span = Math.max(1, (times.at(-1) ?? 0) - from);
  const x = (time: number) => PAD + ((time - from) / span) * (width - PAD * 2);
  const y = (kg: number) => PAD + ((middle + half - kg) / (half * 2)) * (HEIGHT - PAD * 2);
  const points = weights.map(({ kg }, index) => ({ x: x(times[index] ?? 0), y: y(kg) }));
  const end = points.at(-1);
  return (
    <View
      accessible
      accessibilityLabel={`De ${formatKg(weights[0]?.kg ?? 0)} a ${formatKg(weights.at(-1)?.kg ?? 0)}${target ? `, con objetivo en ${formatKg(target)}` : ''}`}
    >
      <Svg width={width} height={HEIGHT}>
        {target ? (
          <Line
            x1={PAD}
            x2={width - PAD}
            y1={y(target)}
            y2={y(target)}
            stroke={colors.textSecondary}
            strokeWidth={1.5}
            strokeDasharray="5 5"
          />
        ) : null}
        <Path
          d={points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')}
          stroke={colors.heat}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {end ? (
          <Circle
            cx={end.x}
            cy={end.y}
            r={7}
            fill={colors.heat}
            stroke={colors.surface}
            strokeWidth={3}
          />
        ) : null}
      </Svg>
      {target ? (
        <Text
          variant="caption"
          tone="secondary"
        >{`Línea punteada: tu objetivo, ${formatKg(target)}`}</Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  flex: { flex: 1 },
  now: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: space.md },
}));
