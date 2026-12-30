import { formatDay, formatPace, type Run } from '@forge/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { formatClock, plural } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { useRun } from '@/lib/run';
import { formatArea, formatKm, useEraseTerritory, useRuns } from '@/lib/territory';
import { BackLink } from '@/ui/back-link';
import { Bar } from '@/ui/bar';
import { LightButton, TextLink } from '@/ui/buttons';
import { BottomSheet, EmptyState, Retry, RowsSkeleton } from '@/ui/feedback';
import { PagedList } from '@/ui/paged-list';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen, useBottomSpace } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Mis carreras (T-29) y borrar todo mi historial de Territorio (docs/17 §6). */
export default function CarrerasScreen() {
  const styles = useStyles();
  const bottom = useBottomSpace();
  const runs = useRuns();
  const pending = useRun((s) => s.pending.length);
  const erase = useEraseTerritory();
  const [asking, setAsking] = useState(false);
  const { data, error, isFetching, refetch } = runs;
  const longest = Math.max(1, ...(data ?? []).map(({ distanceM }) => distanceM));

  return (
    <Screen withTabBar={false} sky="field" style={styles.screen}>
      <PagedList
        pages={runs}
        data={data ?? []}
        keyExtractor={({ id }) => id}
        renderItem={({ item, index }) => (
          <RunRow run={item} order={index} share={item.distanceM / longest} />
        )}
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={[styles.content, { paddingBottom: bottom }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <BackLink />
            <ScreenHeader title="Mis carreras" />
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

/** `share`: cuánto mide respecto de la más larga de la lista. */
function RunRow({ run, share, order }: { run: Run; share: number; order: number }) {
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
      <Bar share={share} order={order} cold={won === 0} />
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  right: { alignItems: 'flex-end' },
  erase: { alignItems: 'flex-start', paddingVertical: space.xl },
}));
