import { formatKg, formatNumber, trainedDayMinDurationSec, type RecordType } from '@forge/shared';
import { router } from 'expo-router';
import { Trophy } from 'lucide-react-native';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { formatClock } from '@/lib/labels';
import { useWorkout } from '@/lib/workout';
import { LightButton } from '@/ui/buttons';
import { Screen } from '@/ui/screen';
import { StatTiles } from '@/ui/stats';
import { Text } from '@/ui/text';
import { radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

const recordLabels: Record<RecordType, string> = {
  max_weight: 'Peso máximo',
  est_1rm: '1RM estimado',
  max_reps: 'Reps máximas',
  camera_reps: 'Reps con cámara',
};

const recordValue = (type: RecordType, value: number) =>
  type === 'max_reps' || type === 'camera_reps' ? `${value} reps` : formatKg(value);

/** Resumen al terminar (T-11). Si no hay señal, espera a que la cola suba el entreno. */
export default function ResumenScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const result = useWorkout((s) => s.lastResult);
  const pending = useWorkout((s) => s.outbox.finish !== null);
  const sync = useWorkout((s) => s.sync);
  const catalog = useWorkout((s) => s.catalog);

  // Se borra al salir y no al tocar "Listo": si no, la pantalla se ve vacía mientras se cierra.
  useEffect(
    () => () => {
      useWorkout.setState({ lastResult: null });
    },
    [],
  );

  if (!result) {
    return (
      <Screen withTabBar={false}>
        <View style={styles.waiting}>
          {pending ? <ActivityIndicator color={colors.fire} size="large" /> : null}
          <Text variant="name" style={styles.center}>
            {pending ? 'Guardando tu entreno…' : 'No hay un entreno para mostrar.'}
          </Text>
          {pending && sync.status === 'offline' ? (
            <Text tone="secondary" style={styles.center}>
              No hay señal. Queda guardado en el teléfono y se sube solo cuando vuelva.
            </Text>
          ) : null}
        </View>
        <LightButton label="Volver a Forja" onPress={() => router.dismissTo('/')} />
      </Screen>
    );
  }

  const { workout, newRecords } = result;

  return (
    <Screen withTabBar={false} scroll>
      <Text variant="label" tone="fire">
        Entreno terminado
      </Text>
      <Text variant="title">{workout.title}</Text>
      <StatTiles
        tiles={[
          { value: formatClock(workout.durationSec ?? 0), label: 'duración' },
          { value: formatNumber(workout.volumeKg), label: 'kg volumen' },
          { value: String(workout.setsCount), label: 'series' },
        ]}
      />

      {(workout.durationSec ?? 0) < trainedDayMinDurationSec ? (
        <Text tone="secondary">
          Duró menos de {trainedDayMinDurationSec / 60} minutos: queda en tu historial, pero no suma
          a la racha.
        </Text>
      ) : null}

      <Text variant="label" tone="tertiary">
        {newRecords.length === 0
          ? 'Récords'
          : `${newRecords.length} ${newRecords.length === 1 ? 'récord nuevo' : 'récords nuevos'}`}
      </Text>
      {newRecords.length === 0 ? (
        <Text tone="secondary">Hoy no hubo récords. La próxima vas por ellos.</Text>
      ) : (
        newRecords.map((record) => (
          <View key={`${record.exerciseId}-${record.type}`} style={styles.record}>
            <View style={styles.trophy}>
              <Trophy color={colors.gold} size={size.icon} strokeWidth={size.iconStroke} />
            </View>
            <View style={styles.flex}>
              <Text variant="cardTitle">{catalog[record.exerciseId]?.name ?? 'Ejercicio'}</Text>
              <Text variant="bodySm" tone="secondary">
                {recordLabels[record.type]}: {recordValue(record.type, record.value)}
                {record.previousValue !== null
                  ? ` (antes ${recordValue(record.type, record.previousValue)})`
                  : ' · primera marca'}
              </Text>
            </View>
          </View>
        ))
      )}

      <LightButton label="Listo" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  waiting: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.lg },
  center: { textAlign: 'center' },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  trophy: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input,
    backgroundColor: colors.hotSurfaceStrong,
  },
  flex: { flex: 1 },
}));
