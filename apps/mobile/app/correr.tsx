import { formatPace } from '@forge/shared';
import { router } from 'expo-router';
import { Flag, Footprints, MapPinOff, Pause, Play, ShieldCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, View } from 'react-native';

import { useNow } from '@/lib/clock';
import { formatClock } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { runSeconds, useRun } from '@/lib/run';
import { startTracking, stopTracking, vibrateLost } from '@/lib/run-tracking';
import { useSession } from '@/lib/session';
import { formatKm } from '@/lib/territory';
import { BackLink } from '@/ui/back-link';
import { LightButton, TextLink } from '@/ui/buttons';
import { Card } from '@/ui/card';
import { Pill } from '@/ui/pill';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { StatTiles } from '@/ui/stats';
import { TerritoryMap } from '@/ui/territory-map';
import { Text } from '@/ui/text';
import { iconSize, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

/** Sin posiciones por este tiempo, la pantalla avisa que falta señal. */
const LOST_MS = 25_000;
/** Con menos que esto no hay carrera que guardar. */
const MIN_RUN_M = 100;

/** Grabar una carrera (T-29): mapa, distancia, tiempo y ritmo. */
export default function CorrerScreen() {
  const active = useRun((s) => s.active !== null);
  return active ? <Running /> : <Ready />;
}

function Ready() {
  const { colors } = useTheme();
  const styles = useStyles();
  const userId = useSession((s) => s.user?.id);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    if (!userId) {
      setError('Espera a tener señal para empezar.');
      return;
    }
    setError(null);
    setStarting(true);
    try {
      await startTracking();
      useRun.getState().begin(userId);
    } catch (reason) {
      setError(errorMessage(reason));
      setStarting(false);
    }
  };

  return (
    <Screen withTabBar={false} scroll>
      <BackLink />
      <ScreenHeader title="Salir a correr" />
      <Card>
        <Rule icon={Footprints}>
          Cierra una vuelta de 1 a 10 km y todo lo que queda adentro es tuyo. Ir y volver por la
          misma calle no gana terreno.
        </Rule>
        <Rule icon={Flag}>
          Cada vuelta suma 100°. Si el lugar ya es de alguien, se lo robas al tener más grados. Sin
          volver, se enfría.
        </Rule>
      </Card>
      <Card>
        <Rule icon={ShieldCheck}>
          Tu recorrido exacto se queda en este teléfono. Al terminar guardamos la distancia, el
          tiempo y el área que encerraste. Los demás ven en el mapa que es tuya, con una forma
          parecida a tu vuelta, pero no dónde empezaste ni a qué hora.
        </Rule>
        <Text variant="bodySm" tone="secondary">
          Puedes borrar todo cuando quieras desde Mis carreras.
        </Text>
      </Card>
      {error ? (
        <Text tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      {starting ? <ActivityIndicator color={colors.fire} style={styles.spinner} /> : null}
      <PrimaryButton
        icon={Play}
        iconFill
        label="Empezar"
        disabled={starting}
        onPress={() => void start()}
      />
    </Screen>
  );
}

function Rule({ icon: Icon, children }: { icon: typeof Flag; children: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.rule}>
      <Icon color={colors.fire} size={iconSize.row} />
      <Text style={styles.flex}>{children}</Text>
    </View>
  );
}

function Running() {
  const styles = useStyles();
  const active = useRun((s) => s.active);
  const track = useRun((s) => s.track);
  const distanceM = useRun((s) => s.distanceM);
  const { pause, resume, finish, discard } = useRun.getState();
  const [error, setError] = useState<string | null>(null);
  const now = useNow(1000);

  const paused = active?.runningSince === null;
  const waitingSince = active?.lastFixAt ?? active?.runningSince ?? now;
  const lost = !paused && now - waitingSince > LOST_MS;
  useEffect(() => {
    if (lost) vibrateLost();
  }, [lost]);

  if (!active) return null;
  // El reloj de la pantalla va hasta un segundo atrás del que empezó la carrera.
  const seconds = Math.max(0, runSeconds(active, now));
  const last = track.at(-1);

  // En pausa el GPS se apaga: no gasta batería si alguien se la olvida.
  const onPause = () => {
    pause();
    void stopTracking();
  };

  const goOn = async () => {
    setError(null);
    try {
      await startTracking();
      resume();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  };

  const leave = (action: () => void, next: () => void) => {
    action();
    void stopTracking();
    next();
  };
  const onDiscard = () => leave(discard, () => router.back());
  const onFinish = () => {
    if (distanceM >= MIN_RUN_M) {
      leave(finish, () => router.replace('/carrera'));
      return;
    }
    confirm('¿Descartar la carrera?', 'Todavía no llegas a los 100 metros.', onDiscard);
  };

  return (
    <Screen withTabBar={false}>
      <View style={styles.top}>
        {lost ? (
          <Pill icon={MapPinOff} tone="hot" label="Sin señal de GPS. Busca un lugar abierto" />
        ) : !last ? (
          <Pill tone="info" label="Buscando tu ubicación…" />
        ) : (
          <Pill tone={paused ? 'info' : 'live'} label={paused ? 'En pausa' : 'Grabando'} />
        )}
      </View>
      {last ? (
        <TerritoryMap style={styles.flex} center={last} track={track} showUser follow />
      ) : (
        <View style={styles.flex} />
      )}
      <Text variant="timer" style={styles.center} numberOfLines={1} adjustsFontSizeToFit>
        {formatClock(seconds)}
      </Text>
      <StatTiles
        tiles={[
          { value: formatKm(distanceM), label: 'distancia', highlight: true },
          { value: formatPace(distanceM, seconds) ?? '–', label: 'min por km' },
        ]}
      />
      {error ? <Text tone="danger">{error}</Text> : null}
      {paused ? (
        <>
          <PrimaryButton icon={Play} iconFill label="Seguir" onPress={() => void goOn()} />
          <LightButton icon={Flag} label="Terminar" onPress={onFinish} />
          <View style={styles.discard}>
            <TextLink
              label="Descartar"
              onPress={() =>
                confirm('¿Descartar la carrera?', 'Se borra y no conquista nada.', onDiscard)
              }
            />
          </View>
        </>
      ) : (
        <PrimaryButton icon={Pause} iconFill label="Pausar" onPress={onPause} />
      )}
    </Screen>
  );
}

/** En el navegador no hay `Alert`. */
function confirm(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Seguir corriendo', style: 'cancel' },
    { text: 'Descartar', style: 'destructive', onPress: onConfirm },
  ]);
}

const useStyles = makeStyles(() => ({
  flex: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'center' },
  center: { textAlign: 'center' },
  spinner: { alignSelf: 'center' },
  rule: { flexDirection: 'row', gap: space.md },
  discard: { alignItems: 'center', paddingVertical: space.sm },
}));
