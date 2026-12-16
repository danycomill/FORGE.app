import { Check, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';

import { ApiRequestError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Avatar } from '@/ui/avatar';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

/**
 * Gyms simulados hasta que exista `GET /gyms` (T-10). La elección se muestra pero todavía no se
 * guarda: T-10 la manda con `PUT /me/gym`.
 */
const MOCK_GYMS = [
  { id: 'mock-1', name: 'Iron Box Palermo', city: 'Buenos Aires' },
  { id: 'mock-2', name: 'SmartFit Centro', city: 'Bogotá' },
  { id: 'mock-3', name: 'Bodytech Chicó', city: 'Bogotá' },
  { id: 'mock-4', name: 'Megatlon Belgrano', city: 'Buenos Aires' },
  { id: 'mock-5', name: 'CrossFit Medellín', city: 'Medellín' },
] as const;

const GOALS = [
  { value: '3', label: '3 días' },
  { value: '4', label: '4 días' },
  { value: '5', label: '5 días' },
  { value: '6', label: '6 días' },
] as const;
type Goal = (typeof GOALS)[number]['value'];

const STEPS = 4;

/** Onboarding en 4 pasos (T-07): nombre y foto → gym → meta semanal → peso corporal opcional. */
export default function OnboardingScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const user = useSession((state) => state.user);
  const updateMe = useSession((state) => state.updateMe);
  const completeOnboarding = useSession((state) => state.completeOnboarding);

  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [gymQuery, setGymQuery] = useState('');
  const [gymId, setGymId] = useState<string | null>(null);
  const [goal, setGoal] = useState<Goal>(String(user?.weeklyGoal ?? 4) as Goal);
  const [weight, setWeight] = useState(user?.bodyweightKg ? String(user.bodyweightKg) : '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const gyms = useMemo(() => {
    const q = gymQuery.trim().toLowerCase();
    return q ? MOCK_GYMS.filter((g) => `${g.name} ${g.city}`.toLowerCase().includes(q)) : MOCK_GYMS;
  }, [gymQuery]);

  const nameValid = displayName.trim().length > 0 && displayName.trim().length <= 40;
  const parsedWeight = weight.trim() === '' ? null : Number(weight.replace(',', '.'));
  const weightValid =
    parsedWeight === null ||
    (Number.isFinite(parsedWeight) && parsedWeight > 20 && parsedWeight < 400);

  async function finish() {
    if (!weightValid) return setError('Escribe un peso entre 20 y 400 kg, o déjalo vacío.');
    setError(null);
    setSaving(true);
    try {
      await updateMe({
        displayName: displayName.trim(),
        weeklyGoal: Number(goal),
        bodyweightKg: parsedWeight === null ? null : Math.round(parsedWeight * 100) / 100,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      completeOnboarding();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : 'Algo salió mal. Prueba de nuevo.');
      setSaving(false);
    }
  }

  const next = () => (step < STEPS - 1 ? setStep(step + 1) : void finish());

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen withTabBar={false} scroll style={styles.content}>
        <View style={styles.progress}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={[styles.bar, i <= step && styles.barActive]} />
          ))}
        </View>
        <Text variant="label" tone="tertiary">
          Paso {step + 1} de {STEPS}
        </Text>

        {step === 0 ? (
          <>
            <Text variant="title">¿Cómo te llamamos?</Text>
            <View style={styles.avatarRow}>
              <Avatar name={displayName || user?.username || '?'} size={72} />
              <Text variant="bodySm" tone="tertiary" style={styles.flex}>
                La foto de perfil llega con la subida de imágenes. Por ahora usamos tus iniciales.
              </Text>
            </View>
            <TextField
              label="Nombre"
              value={displayName}
              onChangeText={setDisplayName}
              autoComplete="name"
              error={nameValid ? undefined : 'Escribe tu nombre (hasta 40 caracteres).'}
              hint={user ? `Tu usuario es @${user.username}` : undefined}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Text variant="title">¿Dónde entrenas?</Text>
            <Text tone="secondary">
              Con tu gym verificamos tus entrenos y te comparamos con tu gente.
            </Text>
            <TextField
              label="Buscar gym"
              placeholder="Nombre o ciudad"
              value={gymQuery}
              onChangeText={setGymQuery}
              autoCorrect={false}
            />
            {gyms.map((gym) => {
              const selected = gym.id === gymId;
              return (
                <Pressable
                  key={gym.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    // Elegir cierra el teclado del buscador: si no, tapa el botón Siguiente.
                    Keyboard.dismiss();
                    setGymId(selected ? null : gym.id);
                  }}
                  style={[styles.row, selected && styles.rowSelected]}
                >
                  <View style={styles.flex}>
                    <Text variant="cardTitle">{gym.name}</Text>
                    <Text variant="bodySm" tone="secondary">
                      {gym.city}
                    </Text>
                  </View>
                  {selected ? <Check color={colors.fire} size={size.icon} /> : null}
                </Pressable>
              );
            })}
            {gyms.length === 0 ? (
              <View style={styles.empty}>
                <Search color={colors.textTertiary} size={size.icon} />
                <Text tone="secondary">
                  No encontramos ese gym. Crear uno nuevo llega con los gyms reales (T-10).
                </Text>
              </View>
            ) : null}
            <Text variant="bodySm" tone="tertiary">
              Datos de ejemplo: la lista real de gyms llega en T-10.
            </Text>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text variant="title">Tu meta semanal</Text>
            <Text tone="secondary">
              Cuántos días por semana quieres entrenar. Tu racha sigue viva mientras la cumplas.
            </Text>
            <SegmentedControl options={GOALS} value={goal} onChange={setGoal} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text variant="title">Tu peso corporal</Text>
            <Text tone="secondary">
              Opcional. Lo usamos para ejercicios con tu peso, como dominadas o fondos.
            </Text>
            <TextField
              label="Peso (kg)"
              placeholder="Ej.: 75,5"
              keyboardType="decimal-pad"
              value={weight}
              onChangeText={setWeight}
              error={weightValid ? undefined : 'Escribe un peso entre 20 y 400 kg, o déjalo vacío.'}
            />
          </>
        ) : null}

        {error ? <Text tone="danger">{error}</Text> : null}

        <View style={styles.spacer} />
        <PrimaryButton
          label={step < STEPS - 1 ? 'Siguiente' : saving ? 'Guardando…' : 'Empezar a entrenar'}
          onPress={next}
          disabled={saving || (step === 0 && !nameValid) || (step === 3 && !weightValid)}
        />
        {step > 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setStep(step - 1)}
            style={styles.link}
          >
            <Text variant="cardTitle" tone="secondary">
              Atrás
            </Text>
          </Pressable>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  content: { flexGrow: 1 },
  spacer: { flexGrow: 1 },
  link: { alignItems: 'center', paddingVertical: space.md },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl },
  progress: { flexDirection: 'row', gap: space.xs },
  bar: { flex: 1, height: 4, borderRadius: radius.pill, backgroundColor: colors.track },
  barActive: { backgroundColor: colors.fire },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowSelected: { borderColor: colors.fire, backgroundColor: colors.hotSurface },
}));
