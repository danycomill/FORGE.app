import { LinearGradient } from 'expo-linear-gradient';
import { Ripples } from '@/ui/ripples';
import { formatPace } from '@forge/shared';
import { router } from 'expo-router';
import { Flag, MapPinOff, Pause, Play } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ask } from '@/lib/dialog';
import { useNow } from '@/lib/clock';
import { formatClock } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { runSeconds, useRun } from '@/lib/run';
import { startTracking, stopTracking, vibrateLost } from '@/lib/run-tracking';
import { useSession } from '@/lib/session';
import { formatKm } from '@/lib/territory';
import { BackLink } from '@/ui/back-link';
import { LightButton, TextLink } from '@/ui/buttons';
import { BottomFade } from '@/ui/sky';
import { Emblem, type EmblemName } from '@/ui/emblem';
import { BottomSheet } from '@/ui/feedback';
import { ExerciseArt } from '@/ui/exercise-art';
import { Pill } from '@/ui/pill';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Roll } from '@/ui/roll';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { StatTiles } from '@/ui/stats';
import { TerritoryMap } from '@/ui/territory-map';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Sin posiciones por este tiempo, la pantalla avisa que falta señal. */
const LOST_MS = 25_000;
/** Quien sale a correr, en la pantalla de antes de empezar. */
const runner = { slug: 'corriendo', equipment: 'bodyweight' } as const;
const RUNNER = 192;
/** Con menos que esto no hay carrera que guardar. */
const MIN_RUN_M = 100;
/** Cifras que entran a lo ancho en el tamaño más grande. */
const HERO_FITS = 4;

/** Grabar una carrera (T-29): mapa, distancia, tiempo y ritmo. */
export default function CorrerScreen() {
  const active = useRun((s) => s.active !== null);
  return active ? <Running /> : <Ready />;
}

function Ready() {
  const styles = useStyles();
  const userId = useSession((s) => s.user?.id);
  const [starting, setStarting] = useState(false);
  const [asking, setAsking] = useState(false);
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
    <Screen withTabBar={false} scroll sky="field" style={styles.ready}>
      <BackLink />
      <LinearGradient
        colors={['#A8EBCA', '#45C1A0', '#087965']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Ripples />
        <ExerciseArt exercise={runner} size={RUNNER} moving bare />
      </LinearGradient>
      <ScreenHeader title="Salir a correr" />
      <Plate>
        <Rule art="loop" title="Cierra una vuelta">
          De 1 a 10 km, y lo de adentro es tuyo. Ir y volver por la misma calle no gana terreno.
        </Rule>
        <Rule art="flame" title="Caliéntalo para que no te lo roben">
          Cada vuelta suma 100°. Con más grados que el dueño, se lo robas. Sin volver, se enfría.
        </Rule>
        <Rule art="lock" title="Tu recorrido es privado">
          Queda en este teléfono. Los demás ven qué zona es tuya, no dónde empezaste ni a qué hora.
        </Rule>
        <View style={styles.more}>
          <TextLink label="Qué guardamos" onPress={() => setAsking(true)} />
        </View>
      </Plate>
      <BottomSheet visible={asking} onClose={() => setAsking(false)} title="Qué guardamos">
        <Text tone="secondary">
          Tu recorrido exacto se queda en este teléfono. Al terminar guardamos la distancia, el
          tiempo y el área que encerraste. Los demás ven en el mapa que es tuya, con una forma
          parecida a tu vuelta, pero no dónde empezaste ni a qué hora.
        </Text>
        <Text tone="secondary">Puedes borrar todo cuando quieras desde Mis carreras.</Text>
        <LightButton label="Entendido" onPress={() => setAsking(false)} />
      </BottomSheet>
      <View style={styles.flex} />
      {error ? (
        <Text tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <PrimaryButton
        heat
        icon={Play}
        iconFill
        label="Empezar"
        busy={starting}
        onPress={() => void start()}
      />
    </Screen>
  );
}

type RuleProps = { art: EmblemName; title: string; children: string };

function Rule({ art, title, children }: RuleProps) {
  const styles = useStyles();
  return (
    <View style={styles.rule}>
      <Emblem name={art} />
      <View style={styles.flex}>
        <Text variant="cardTitle">{title}</Text>
        <Text variant="bodySm" tone="secondary">
          {children}
        </Text>
      </View>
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
  const [amount = '', unit = ''] = formatKm(distanceM).split(/\s/);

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
    <Screen withTabBar={false} sky="none" style={styles.running}>
      <View style={styles.map}>
        {last ? (
          <TerritoryMap
            style={styles.fullMap}
            center={last}
            track={track}
            showUser
            follow
            creditOnTop
          />
        ) : null}
        <BottomFade height={space.xxxl * 2} />
        <View style={styles.status}>
          {lost ? (
            <Pill icon={MapPinOff} tone="hot" label="Sin señal de GPS. Busca un lugar abierto" />
          ) : !last ? (
            <Pill label="Buscando tu ubicación…" />
          ) : (
            <Pill tone={paused ? 'neutral' : 'live'} label={paused ? 'En pausa' : 'Grabando'} />
          )}
        </View>
      </View>
      <View accessible style={styles.distance}>
        <Roll fixed value={amount} variant="hero" scale={Math.min(1, HERO_FITS / amount.length)} />
        <Text variant="name" tone="secondary">
          {unit}
        </Text>
      </View>
      <StatTiles
        tiles={[
          { value: formatClock(seconds), label: 'tiempo' },
          { value: formatPace(distanceM, seconds) ?? '–', label: 'min por km' },
        ]}
      />
      {error ? <Text tone="danger">{error}</Text> : null}
      {paused ? (
        <>
          <PrimaryButton heat icon={Play} iconFill label="Seguir" onPress={() => void goOn()} />
          <LightButton icon={Flag} label="Terminar" onPress={onFinish} />
          <View style={styles.discard}>
            <TextLink
              danger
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

function confirm(title: string, message: string, onConfirm: () => void) {
  ask(title, message, [
    { text: 'Seguir corriendo', style: 'cancel' },
    { text: 'Descartar', style: 'destructive', onPress: onConfirm },
  ]);
}

const useStyles = makeStyles(() => ({
  flex: { flex: 1 },
  ready: { flexGrow: 1 },
  hero: { alignItems: 'center', overflow: 'hidden', borderRadius: 24 },
  more: { alignItems: 'flex-start' },
  distance: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  rule: { flexDirection: 'row', gap: space.lg },
  // El mapa llega hasta los bordes y hasta arriba: los datos quedan debajo.
  running: { paddingTop: 0 },
  map: { flex: 1, marginHorizontal: -space.xl },
  fullMap: { flex: 1, borderRadius: 0 },
  status: { position: 'absolute', top: space.lg, left: space.xl },
  discard: { alignItems: 'center' },
}));
