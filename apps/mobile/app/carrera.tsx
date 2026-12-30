import {
  areaM2,
  formatPace,
  loopHeat,
  shareableTrack,
  territories,
  trackLines,
  type ZoneResult,
} from '@forge/shared';
import { router } from 'expo-router';
import { CloudOff, Share } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PixelRatio, Platform, View, type ViewInstance } from 'react-native';

import { usePublishPhoto } from '@/lib/feed';
import { formatClock } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { uploadRuns, useRun } from '@/lib/run';
import { formatArea, formatKm, zoneResultLabels } from '@/lib/territory';
import { LightButton } from '@/ui/buttons';
import { BottomFade } from '@/ui/sky';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { RouteCard } from '@/ui/route-card';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { StatTiles } from '@/ui/stats';
import { TerritoryMap, type MapArea } from '@/ui/territory-map';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

const results: readonly ZoneResult[] = ['captured', 'stolen', 'reinforced', 'contested'];
const MAP_FADE = 160;
/** Cifras que entran a lo ancho en el tamaño más grande. */
const HERO_FITS = 4;
/** La imagen para publicar, en píxeles. */
const IMAGE_SIDE = 1080;

/** Resumen de la carrera (T-29, T-30): el recorrido, lo conquistado y la imagen para publicar. */
export default function CarreraScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const last = useRun((s) => s.last);
  const track = useRun((s) => s.track);
  const waiting = useRun((s) => s.pending.some((run) => run.request.id === s.last?.request.id));
  const [retrying, setRetrying] = useState(false);

  const result = last?.result ?? null;
  const areas = useMemo<MapArea[]>(() => {
    const pick = (contested: boolean) =>
      territories(
        (result?.zones ?? [])
          .filter((item) => (item.result === 'contested') === contested)
          .map(({ zone }) => zone),
      );
    const draw = (color: string, contested: boolean) =>
      pick(contested).map(({ rings, center }) => ({
        key: `${color}:${center.lat}:${center.lng}`,
        rings,
        center,
        color,
        heat: loopHeat,
      }));
    return [...draw(colors.fire, false), ...draw(colors.textSecondary, true)];
  }, [result, colors]);
  const done = () => router.dismissTo('/arena');

  if (!last) {
    return (
      <Screen withTabBar={false}>
        <Text variant="name">No hay una carrera para mostrar.</Text>
        <LightButton label="Volver al mapa" onPress={done} />
      </Screen>
    );
  }

  const { distanceM, durationSec } = last.request;
  const [amount = '', unit = ''] = formatKm(distanceM).split(/\s/);
  const retry = async () => {
    setRetrying(true);
    await uploadRuns();
    setRetrying(false);
  };

  return (
    <Screen withTabBar={false} scroll sky="none" style={styles.screen}>
      {track[0] ? (
        <View style={styles.map}>
          <TerritoryMap
            style={styles.fullMap}
            center={track[0]}
            track={track}
            areas={areas}
            fitTrack
            creditOnTop
          />
          <BottomFade height={MAP_FADE} />
        </View>
      ) : null}
      <View style={track[0] ? styles.over : undefined}>
        <ScreenHeader
          title="¡Buena carrera!"
          subtitle={result ? headline(result.run.capturedM2 + result.run.stolenM2) : undefined}
        />
      </View>
      <View accessible style={styles.distance}>
        <Roll fixed value={amount} variant="hero" scale={Math.min(1, HERO_FITS / amount.length)} />
        <Text variant="name" tone="secondary">
          {unit}
        </Text>
      </View>
      <StatTiles
        tiles={[
          { value: formatClock(durationSec), label: 'tiempo' },
          { value: formatPace(distanceM, durationSec) ?? '–', label: 'min por km' },
        ]}
      />
      {result && !result.run.counts ? (
        <View style={styles.section}>
          <Text variant="name">Esta carrera no suma</Text>
          <Text tone="secondary">
            Fue demasiado rápida para ir corriendo o el teléfono usó una ubicación simulada. Queda
            en tu historial, pero no gana territorio ni cuenta para la racha.
          </Text>
        </View>
      ) : null}
      {result?.run.counts ? (
        <Plate hot={result.zones.length > 0} title="Tu territorio">
          {result.zones.length === 0 ? (
            <Text tone="secondary">
              Esta vez no cerraste una vuelta. Termina cerca de un punto por el que ya pasaste, con
              1 a 10 km de recorrido, y lo que quede adentro es tuyo.
            </Text>
          ) : (
            <View style={styles.results}>
              {results.map((kind) => {
                const area = areaM2(
                  result.zones.filter((item) => item.result === kind).map(({ zone }) => zone),
                );
                return area > 0 ? (
                  <View key={kind} accessible style={styles.result}>
                    <Text variant="stat" tone="fire">
                      {formatArea(Math.round(area))}
                    </Text>
                    <Text tone="secondary">{zoneResultLabels[kind]}</Text>
                  </View>
                ) : null;
              })}
            </View>
          )}
          {result.zones.some((item) => item.result === 'contested') ? (
            <Text variant="caption" tone="secondary">
              En disputa: ahí otra persona todavía tiene más grados. Vuelve a rodearlo otro día.
            </Text>
          ) : null}
        </Plate>
      ) : null}
      {!result && waiting ? (
        <View style={styles.pending}>
          {retrying ? (
            <ActivityIndicator color={colors.fire} />
          ) : (
            <CloudOff color={colors.textSecondary} />
          )}
          <Text variant="bodySm" tone="secondary" style={styles.flex}>
            Tu carrera está guardada en el teléfono. Se sube sola cuando haya señal.
          </Text>
          <LightButton label="Reintentar" disabled={retrying} onPress={() => void retry()} />
        </View>
      ) : null}
      {!result && !waiting ? (
        <Text tone="danger">No pudimos guardar esta carrera. El recorrido sigue acá arriba.</Text>
      ) : null}
      <Publish />
      <PrimaryButton label="Listo" onPress={done} />
    </Screen>
  );
}

const headline = (won: number) => (won > 0 ? `Ganaste ${formatArea(won)}` : 'Cada kilómetro suma');

/** Publicar la imagen es decisión de cada uno, carrera por carrera (docs/17 §6). */
function Publish() {
  const last = useRun((s) => s.last);
  const track = useRun((s) => s.track);
  const card = useRef<ViewInstance>(null);
  const publish = usePublishPhoto();
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shareable = useMemo(() => shareableTrack(track), [track]);
  if (!last || trackLines(shareable).length === 0) return null;
  if (publish.isSuccess) return <Text tone="live">Publicada en Social.</Text>;

  const { distanceM, durationSec } = last.request;
  const onPublish = async () => {
    setError(null);
    setWorking(true);
    try {
      const { captureRef } = await import('react-native-view-shot');
      // Android recibe el tamaño en píxeles y iOS, en puntos.
      const side = IMAGE_SIDE / (Platform.OS === 'ios' ? PixelRatio.get() : 1);
      const uri = await captureRef(card, {
        format: 'jpg',
        quality: 0.9,
        width: side,
        height: side,
      });
      const photo = { uri, width: IMAGE_SIDE, height: IMAGE_SIDE };
      await publish.mutateAsync({ photo, text: `Corrí ${formatKm(distanceM)}` });
    } catch (reason) {
      setError(errorMessage(reason));
    }
    setWorking(false);
  };

  if (!open) {
    return <LightButton icon={Share} label="Publicar mi recorrido" onPress={() => setOpen(true)} />;
  }
  return (
    <>
      <RouteCard ref={card} track={shareable} distanceM={distanceM} durationSec={durationSec} />
      <Text variant="bodySm" tone="secondary">
        Sale sin los primeros ni los últimos 300 m y sin el nombre de las calles. La ven quienes te
        siguen.
      </Text>
      {error ? <Text tone="danger">{error}</Text> : null}
      <LightButton
        icon={Share}
        label={working ? 'Publicando…' : 'Publicar en Social'}
        disabled={working}
        onPress={() => void onPublish()}
      />
    </>
  );
}

const useStyles = makeStyles(() => ({
  flex: { flex: 1 },
  screen: { gap: space.xl },
  // De borde a borde de la pantalla.
  map: { height: 380, marginHorizontal: -space.xl, marginTop: -space.lg },
  fullMap: { flex: 1, borderRadius: 0 },
  // El título se apoya donde el mapa ya se apagó.
  over: { marginTop: -space.xxxl * 2 },
  distance: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  section: { gap: space.sm },
  results: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg },
  result: { width: '50%', gap: 2 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: space.md },
}));
