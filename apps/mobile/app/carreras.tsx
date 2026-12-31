import { LinearGradient } from 'expo-linear-gradient';
import { formatDay, formatPace, type Run } from '@forge/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { formatClock, plural } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { useRun } from '@/lib/run';
import { formatArea, formatKm, useEraseTerritory, useRuns } from '@/lib/territory';
import { BackLink } from '@/ui/back-link';
import { LightButton, TextLink } from '@/ui/buttons';
import { Emblem } from '@/ui/emblem';
import { BottomSheet, EmptyState, Retry, RowsSkeleton } from '@/ui/feedback';
import { PagedList } from '@/ui/paged-list';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen, useBottomSpace } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { StatTiles } from '@/ui/stats';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

/** Mis carreras (T-29) y borrar todo mi historial de Territorio (docs/17 §6). */
export default function CarrerasScreen() {
  const styles = useStyles();
  const bottom = useBottomSpace();
  const runs = useRuns();
  const pending = useRun((s) => s.pending.length);
  const erase = useEraseTerritory();
  const [asking, setAsking] = useState(false);
  const { data, error, isFetching, refetch } = runs;

  return (
    <Screen withTabBar={false} sky="field" style={styles.screen}>
      <PagedList
        pages={runs}
        data={data ?? []}
        keyExtractor={({ id }) => id}
        renderItem={({ item }) => <RunRow run={item} />}
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={[styles.content, { paddingBottom: bottom }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <BackLink />
            <ScreenHeader title="Mis carreras" />
            {data && data.length > 1 ? <LastRuns runs={data.slice(0, SHOWN).reverse()} /> : null}
            {pending > 0 ? (
              <Text variant="bodySm" tone="secondary">
                {plural(pending, 'carrera espera', 'carreras esperan')} señal para subirse.
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          error ? (
            <Retry
              message={errorMessage(error)}
              loading={isFetching}
              onPress={() => void refetch()}
            />
          ) : data ? (
            <EmptyState
              title="Todavía no corriste"
              message="Tu primera carrera ya puede ganar territorio."
              action={{ label: 'Salir a correr', onPress: () => router.push('/correr') }}
            />
          ) : (
            <RowsSkeleton />
          )
        }
        end={
          data?.length ? (
            <View style={styles.erase}>
              <TextLink
                danger
                label="Borrar mis carreras y mi territorio"
                onPress={() => setAsking(true)}
              />
            </View>
          ) : undefined
        }
      />
      <BottomSheet
        visible={asking}
        onClose={() => setAsking(false)}
        title="¿Borrar tus carreras y tu territorio?"
      >
        <Text tone="secondary">
          Se borran para siempre y tu territorio queda libre. Los días de tu racha no cambian.
        </Text>
        {erase.error ? <Text tone="danger">{errorMessage(erase.error)}</Text> : null}
        <PrimaryButton
          busy={erase.isPending}
          label={erase.isPending ? 'Borrando…' : 'Borrar todo'}
          onPress={() => erase.mutate(undefined, { onSuccess: () => setAsking(false) })}
        />
        <LightButton label="Cancelar" onPress={() => setAsking(false)} />
      </BottomSheet>
    </Screen>
  );
}

const SHOWN = 12;

/** Las últimas, una columna por carrera, con la más larga encendida. */
function LastRuns({ runs }: { runs: readonly Run[] }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const total = runs.reduce((sum, { distanceM }) => sum + distanceM, 0);
  const longest = Math.max(1, ...runs.map(({ distanceM }) => distanceM));
  const won = runs.reduce((sum, { capturedM2, stolenM2 }) => sum + capturedM2 + stolenM2, 0);
  return (
    <Plate title={`Tus últimas ${runs.length}`} aside={<Emblem name="shoe" size={64} bare />}>
      <View
        accessible
        accessibilityLabel={`La más larga, ${formatKm(longest)}`}
        style={styles.chart}
      >
        {runs.map(({ id, distanceM }) => {
          const best = distanceM === longest;
          return (
            <View key={id} style={styles.column}>
              {best ? (
                <Text variant="caption" style={styles.best}>
                  {formatKm(distanceM)}
                </Text>
              ) : null}
              <LinearGradient
                colors={best ? ['#FFA455', '#FF6326'] : [colors.fat, colors.live]}
                style={[styles.stick, { height: `${Math.max(6, (distanceM / longest) * 80)}%` }]}
              />
            </View>
          );
        })}
      </View>
      <StatTiles
        tiles={[
          { value: formatKm(total), label: 'corridos' },
          { value: formatArea(won), label: 'ganados' },
        ]}
      />
    </Plate>
  );
}

function RunRow({ run }: { run: Run }) {
  const styles = useStyles();
  const won = run.capturedM2 + run.stolenM2;
  const pace = formatPace(run.distanceM, run.durationSec);
  return (
    <View style={styles.run}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text variant="cardTitle">{formatDay(new Date(run.startedAt))}</Text>
          <Text variant="caption" tone="secondary">
            {[formatClock(run.durationSec), pace && `${pace} min/km`].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <View style={styles.right}>
          <Text variant="stat">{formatKm(run.distanceM)}</Text>
          <Text variant="caption" tone={won > 0 ? 'fire' : 'secondary'}>
            {!run.counts ? 'No suma' : won > 0 ? `+${formatArea(won)}` : 'Sin cerrar vuelta'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  screen: { paddingTop: 0, paddingBottom: 0 },
  // De borde a borde: si no, la lista corta la sombra del botón de volver.
  list: { marginHorizontal: -space.xl },
  content: { paddingTop: space.lg, paddingHorizontal: space.xl },
  header: { gap: space.lg, paddingBottom: space.sm },
  run: {
    gap: space.md,
    paddingVertical: space.lg,
    paddingHorizontal: space.lg,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
    marginTop: space.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  chart: { height: 120, flexDirection: 'row', alignItems: 'flex-end', gap: space.xs + 2 },
  column: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  stick: { width: '100%', borderRadius: radius.small },
  best: { width: 64, textAlign: 'center' },
  right: { alignItems: 'flex-end' },
  erase: { alignItems: 'flex-start', paddingVertical: space.xl },
}));
