import { bodyweightSchema, formatNumber, type Gym } from '@forge/shared';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, View } from 'react-native';

import { ApiRequestError } from '@/lib/api';
import { saveMyGym } from '@/lib/gyms';
import { parseBodyweight } from '@/lib/labels';
import { useSession } from '@/lib/session';
import { Avatar } from '@/ui/avatar';
import { GoalPicker } from '@/ui/goal-picker';
import { GymPicker } from '@/ui/gym-picker';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { radius, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

const STEPS = 4;

/** Onboarding en 4 pasos (T-07): nombre y foto → gym → meta semanal → peso corporal opcional. */
export default function OnboardingScreen() {
  const styles = useStyles();
  const user = useSession((state) => state.user);
  const updateMe = useSession((state) => state.updateMe);
  const completeOnboarding = useSession((state) => state.completeOnboarding);

  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [gym, setGym] = useState<Gym | null>(null);
  const [goal, setGoal] = useState(user?.weeklyGoal ?? 4);
  const [weight, setWeight] = useState(
    user?.bodyweightKg ? formatNumber(user.bodyweightKg, 2) : '',
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const nameValid = displayName.trim().length > 0 && displayName.trim().length <= 40;
  const bodyweight = bodyweightSchema.nullable().safeParse(parseBodyweight(weight));
  const weightError = bodyweight.error?.issues[0]?.message;

  async function finish() {
    if (!bodyweight.success) return;
    setError(null);
    setSaving(true);
    try {
      if (gym) await saveMyGym(gym.id);
      await updateMe({
        displayName: displayName.trim(),
        weeklyGoal: goal,
        bodyweightKg: bodyweight.data,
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
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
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
                Pronto podrás subir tu foto. Por ahora usamos tus iniciales.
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
            <GymPicker value={gym} onChange={setGym} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text variant="title">Tu meta semanal</Text>
            <Text tone="secondary">
              Cuántos días por semana quieres entrenar. Tu racha sigue viva mientras la cumplas.
            </Text>
            <GoalPicker value={goal} onChange={setGoal} />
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
              error={weightError}
            />
          </>
        ) : null}

        {error ? <Text tone="danger">{error}</Text> : null}

        <View style={styles.spacer} />
        <PrimaryButton
          label={step < STEPS - 1 ? 'Siguiente' : saving ? 'Guardando…' : 'Empezar a entrenar'}
          onPress={next}
          disabled={saving || (step === 0 && !nameValid) || (step === 3 && !bodyweight.success)}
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
  progress: { flexDirection: 'row', gap: space.xs },
  bar: { flex: 1, height: 4, borderRadius: radius.pill, backgroundColor: colors.track },
  barActive: { backgroundColor: colors.fire },
}));
