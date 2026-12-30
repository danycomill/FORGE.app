import { bodyMuscles } from '@forge/shared';
import { View } from 'react-native';

import { muscleGroupLabels, plural } from '@/lib/labels';
import type { MuscleWeek } from '@/lib/users';

import { Bar } from './bar';
import { BodyMap } from './body-map';
import { ExerciseArt } from './exercise-art';
import { Plate } from './plate';
import { Text } from './text';
import { space } from './theme';
import { makeStyles } from './theme-provider';

type MusclePlateProps = {
  title: string;
  week: MuscleWeek;
  /** Es tu cuerpo: además de lo que trabajaste, dice qué te falta. */
  mine?: boolean;
};

/** Cuántos músculos se nombran: los que más trabajaste, y los que siguen fríos. */
const NAMED = 4;
const BODY = 300;
const ART = 64;

/** "Espalda, Glúteos y Gemelos". */
const join = (names: readonly string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : (names[0] ?? '');

/** Tu cuerpo, encendido donde trabajaste, con las series de cada músculo y lo que quedó frío. */
export function MusclePlate({ title, week: { sets, exercises }, mine = false }: MusclePlateProps) {
  const styles = useStyles();
  const worked = bodyMuscles
    .map((muscle) => ({ muscle, count: sets[muscle] ?? 0 }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
  const cold = bodyMuscles.filter((muscle) => !sets[muscle]).map((m) => muscleGroupLabels[m]);
  const max = worked[0]?.count ?? 1;
  const [first, ...rest] = exercises;
  if (!first || worked.length === 0) return null;

  return (
    <Plate title={title}>
      <BodyMap sets={sets} height={BODY} />
      <View style={styles.muscles}>
        {worked.slice(0, NAMED).map(({ muscle, count }, index) => (
          <View
            key={muscle}
            accessible
            accessibilityLabel={`${muscleGroupLabels[muscle]}: ${plural(count, 'serie', 'series')}`}
            style={styles.muscle}
          >
            <View style={styles.line}>
              <Text variant="label" numberOfLines={1} style={styles.shrink}>
                {muscleGroupLabels[muscle]}
              </Text>
              <Text variant="value">{count}</Text>
            </View>
            <Bar share={count / max} order={index} />
          </View>
        ))}
      </View>
      {mine ? (
        <Text tone="secondary">
          {cold.length === 0
            ? 'Trabajaste todo el cuerpo.'
            : cold.length > NAMED
              ? `Quedan ${cold.length} músculos sin trabajar.`
              : `Te falta trabajar ${join(cold).toLowerCase()}.`}
        </Text>
      ) : null}
      <View style={styles.exercise}>
        <ExerciseArt exercise={first} size={ART} moving />
        <View style={styles.names}>
          <Text variant="caption" tone="secondary">
            Lo que más repetiste
          </Text>
          <Text variant="cardTitle" numberOfLines={1}>
            {first.name}
          </Text>
          {rest.length > 0 ? (
            <Text variant="caption" tone="secondary">
              y {plural(rest.length, 'ejercicio más', 'ejercicios más')}
            </Text>
          ) : null}
        </View>
      </View>
    </Plate>
  );
}

const useStyles = makeStyles(() => ({
  muscles: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xl, rowGap: space.md },
  // Dos por renglón: la mitad del ancho, sin la separación.
  muscle: { flexGrow: 1, flexBasis: '40%', gap: space.xs },
  line: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  shrink: { flexShrink: 1 },
  exercise: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  names: { flex: 1, gap: 2 },
}));
