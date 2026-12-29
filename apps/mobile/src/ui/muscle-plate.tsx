import { bodyMuscles } from '@forge/shared';
import { View } from 'react-native';

import { muscleGroupLabels, plural } from '@/lib/labels';
import type { MuscleWeek } from '@/lib/users';

import { Bar } from './bar';
import { ArtCredit, ExerciseArt } from './exercise-art';
import { Plate } from './plate';
import { Text } from './text';
import { space } from './theme';
import { makeStyles } from './theme-provider';

type MusclePlateProps = {
  title: string;
  week: MuscleWeek;
};

/** Cuántos músculos se nombran: los que más trabajaste. */
const NAMED = 4;
const ART = 148;
const SMALL_ART = 44;

/** Los músculos que más trabajaste, con sus series, y el ejercicio que más repetiste en movimiento. */
export function MusclePlate({ title, week: { sets, exercises } }: MusclePlateProps) {
  const styles = useStyles();
  const worked = bodyMuscles
    .map((muscle) => ({ muscle, count: sets[muscle] ?? 0 }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
  const max = worked[0]?.count ?? 1;
  const [first, ...rest] = exercises;
  if (!first || worked.length === 0) return null;

  return (
    <Plate title={title}>
      <View style={styles.row}>
        <View style={styles.art}>
          <ExerciseArt exercise={first} size={ART} moving />
          <ArtCredit />
        </View>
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
      </View>
      <View style={styles.exercises}>
        <View style={styles.names}>
          <Text variant="cardTitle" numberOfLines={1}>
            {first.name}
          </Text>
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {rest.length > 0
              ? `y ${plural(rest.length, 'ejercicio más', 'ejercicios más')}`
              : 'Tu único ejercicio'}
          </Text>
        </View>
        {rest.slice(0, 3).map((exercise) => (
          <ExerciseArt key={exercise.id} exercise={exercise} size={SMALL_ART} />
        ))}
      </View>
    </Plate>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  art: { gap: space.xs },
  muscles: { flex: 1, gap: space.md },
  muscle: { gap: space.xs },
  line: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  shrink: { flexShrink: 1 },
  exercises: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  names: { flex: 1, gap: 2 },
}));
