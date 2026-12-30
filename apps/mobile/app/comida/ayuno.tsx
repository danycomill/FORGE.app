import { ADULT_AGE, ageOn, fastingPlans, fastProgress, type Fast } from '@forge/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Fill } from '@/features/food/macros';
import { useNow, useToday } from '@/lib/clock';
import { ask } from '@/lib/dialog';
import { endFast, setPrefs, startFast, useFood, usePrefs } from '@/lib/food';
import { formatClock } from '@/lib/labels';
import { BackLink } from '@/ui/back-link';
import { Brasa } from '@/ui/brasa';
import { LightButton } from '@/ui/buttons';
import { Chip } from '@/ui/pill';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

/** "19:30", o "mañana 11:30". */
function clockAt(time: number, now: number): string {
  const date = new Date(time);
  const hour = `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  const days = new Date(time).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0);
  return days > 0 ? `mañana ${hour}` : days < 0 ? `ayer ${hour}` : hour;
}

/** El reloj del ayuno (T-32). Solo mayores de edad. */
export default function AyunoScreen() {
  const today = useToday();
  const profile = useFood((s) => s.profile);
  const fast = useFood((s) => s.fast);
  const age = profile ? ageOn(profile.birthDate, today) : null;
  return (
    <Screen withTabBar={false} scroll sky="ice">
      <BackLink />
      <ScreenHeader title="Ayuno" />
      {age === null ? (
        <>
          <Text tone="secondary">
            Antes de empezar, completa tu meta: el ayuno es solo para mayores de 18 años.
          </Text>
          <PrimaryButton label="Completar mi meta" onPress={() => router.push('/comida/meta')} />
        </>
      ) : age < ADULT_AGE ? (
        <Text tone="secondary">
          El ayuno es solo para mayores de 18 años. A tu edad, saltarte comidas te quita energía
          para crecer y entrenar.
        </Text>
      ) : fast ? (
        <Running fast={fast} />
      ) : (
        <Choose />
      )}
    </Screen>
  );
}

function Choose() {
  const styles = useStyles();
  const now = useNow(30_000);
  const { fastingRead } = usePrefs();
  const [hours, setHours] = useState<number>(fastingPlans[0]);
  const start = () => {
    if (fastingRead) return startFast(hours);
    ask(
      'Antes de ayunar',
      'No lo hagas si estás embarazada o amamantas, tienes diabetes, tomas medicación con comida o tuviste un trastorno alimentario. Si te mareas o te sientes mal, come. Ante la duda, pregúntale a tu médico.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Lo entiendo, empezar',
          onPress: () => {
            setPrefs({ fastingRead: true });
            startFast(hours);
          },
        },
      ],
    );
  };
  return (
    <>
      <Plate>
        <View style={styles.top}>
          <View style={styles.flex}>
            <Text variant="big">{`${hours} h`}</Text>
            <Text tone="secondary">{`Si empiezas ahora, comes ${clockAt(now + hours * 3_600_000, now)}.`}</Text>
          </View>
          <Brasa playful size={104} heat="hot" />
        </View>
        <View style={styles.chips}>
          {fastingPlans.map((plan) => (
            <Chip
              key={plan}
              label={`${plan} : ${24 - plan}`}
              accessibilityLabel={`${plan} horas de ayuno y ${24 - plan} para comer`}
              selected={plan === hours}
              onPress={() => setHours(plan)}
            />
          ))}
        </View>
      </Plate>
      <PrimaryButton label="Empezar" onPress={start} />
      <Text variant="bodySm" tone="secondary">
        El agua, el té y el café sin azúcar no cortan el ayuno. Ayunar no es mejor que comer menos:
        es otra forma de organizarte.
      </Text>
    </>
  );
}

const QUARTER = 900_000;

function Running({ fast }: { fast: Fast }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const now = useNow(1000);
  const { leftSec, elapsedSec, share, done } = fastProgress(fast, now);
  const end = fast.startedAt + fast.hours * 3_600_000;
  const shift = (by: number) => startFast(fast.hours, Math.min(now, fast.startedAt + by));
  return (
    <>
      <Plate>
        <View style={styles.top}>
          <View style={styles.flex}>
            <Text variant="label" tone="secondary">
              {done ? 'Llegaste. Ya puedes comer' : 'Te faltan'}
            </Text>
            <Roll fixed value={formatClock(done ? elapsedSec : leftSec)} variant="big" />
          </View>
          <Brasa
            playful
            size={104}
            heat={done ? 'molten' : 'hot'}
            mood={done ? 'happy' : 'calm'}
            cheer={done ? 1 : 0}
          />
        </View>
        <Fill share={share} height={22} color={done ? colors.heat : colors.water} />
        <View style={styles.ends}>
          <Text variant="label">{`Empezó ${clockAt(fast.startedAt, now)}`}</Text>
          <Text variant="label">{`Termina ${clockAt(end, now)}`}</Text>
        </View>
      </Plate>
      <View style={styles.block}>
        <Text variant="label" tone="secondary">
          ¿Empezaste a otra hora?
        </Text>
        <View style={styles.chips}>
          <Chip label="15 min antes" onPress={() => shift(-QUARTER)} />
          <Chip label="15 min después" onPress={() => shift(QUARTER)} />
        </View>
      </View>
      {done ? (
        <PrimaryButton heat label="Terminar" onPress={endFast} />
      ) : (
        <LightButton
          label="Terminar antes"
          onPress={() =>
            ask('¿Terminar el ayuno?', 'Comer cuando lo necesitas está bien.', [
              { text: 'Seguir', style: 'cancel' },
              { text: 'Terminar', onPress: endFast },
            ])
          }
        />
      )}
    </>
  );
}

const useStyles = makeStyles(() => ({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  ends: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  block: { gap: space.sm },
}));
