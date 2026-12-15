import { formatNumber, timezoneSchema } from '@forge/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { BackHandler, View } from 'react-native';

import { authApi, signOutEverywhere } from '@/features/auth/auth-api';
import { CreateGymRow, GymRow } from '@/features/onboarding/gym-row';
import {
  MOCK_GYMS,
  normalizeSearch,
  searchGyms,
  type GymOption,
} from '@/features/onboarding/mock-gyms';
import {
  onboardingFormSchema,
  type OnboardingFormValues,
} from '@/features/onboarding/onboarding-form';
import { errorMessage, FormField, formErrorMap } from '@/lib/forms';
import { useSession } from '@/lib/session';
import { Avatar } from '@/ui/avatar';
import { BackHeader } from '@/ui/back-header';
import { Card } from '@/ui/card';
import { FormScreen } from '@/ui/form-screen';
import { PrimaryButton } from '@/ui/primary-button';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { TextLink } from '@/ui/text-link';
import { radius, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

const STEPS = [
  { title: 'Tu perfil', subtitle: 'Así te van a ver en FORGE.' },
  { title: 'Tu gym', subtitle: 'Para competir en el ranking de tu gym.' },
  { title: 'Tu meta', subtitle: '¿Cuántos días por semana vas a entrenar?' },
  {
    title: 'Tu peso',
    subtitle: 'Es opcional. Sirve para calcular el volumen de los ejercicios con tu propio peso.',
  },
] as const;

const LAST_STEP = STEPS.length - 1;

const GOAL_OPTIONS = ['3', '4', '5', '6'].map((value) => ({ value, label: value }));

/** Zona horaria del teléfono: define cuándo empieza el día y la semana de la racha. */
function deviceTimezone(): string | undefined {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return timezoneSchema.safeParse(zone).success ? zone : undefined;
}

/** Onboarding en 4 pasos: perfil → gym → meta semanal → peso corporal (docs/12 · T-07). */
export default function OnboardingScreen() {
  const styles = useStyles();
  const user = useSession((state) => state.user);
  const setUser = useSession((state) => state.setUser);
  const completeOnboarding = useSession((state) => state.completeOnboarding);

  const [step, setStep] = useState(0);
  const [gyms, setGyms] = useState<GymOption[]>(() => [...MOCK_GYMS]);
  const [gymId, setGymId] = useState<string | null>(null);
  const [gymQuery, setGymQuery] = useState('');

  const { control, handleSubmit, trigger, setValue, setError, formState } = useForm({
    resolver: zodResolver(onboardingFormSchema, { error: formErrorMap }),
    defaultValues: {
      displayName: user?.displayName ?? '',
      weeklyGoal: user?.weeklyGoal ?? 4,
      bodyweight: user?.bodyweightKg == null ? '' : formatNumber(user.bodyweightKg, 2),
    },
  });
  const displayName = useWatch({ control, name: 'displayName' });
  const weeklyGoal = useWatch({ control, name: 'weeklyGoal' });

  const save = useMutation({
    // El gym todavía no se guarda: llega con la API de gyms y el check-in (T-10).
    mutationFn: (values: OnboardingFormValues) =>
      authApi.updateMe({
        displayName: values.displayName,
        weeklyGoal: values.weeklyGoal,
        bodyweightKg: values.bodyweight,
        timezone: deviceTimezone(),
      }),
    // Con el onboarding completo, el guard de rutas lleva a Forja.
    onSuccess: (me) => {
      setUser(me);
      completeOnboarding();
    },
    onError: (error) => setError('root', { message: errorMessage(error) }),
  });

  const goBack = useCallback(() => setStep((current) => Math.max(0, current - 1)), []);

  // El botón atrás de Android vuelve al paso anterior en lugar de salir de la app.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (step === 0) return false;
        goBack();
        return true;
      });
      return () => subscription.remove();
    }, [step, goBack]),
  );

  async function next() {
    if (step === 0 && !(await trigger('displayName'))) return;
    if (step < LAST_STEP) {
      setStep(step + 1);
      return;
    }
    await handleSubmit((values) => save.mutate(values))();
  }

  const results = useMemo(() => searchGyms(gyms, gymQuery), [gyms, gymQuery]);
  const newGymName = gymQuery.trim();
  const canCreateGym =
    newGymName.length >= 3 &&
    !gyms.some((gym) => normalizeSearch(gym.name) === normalizeSearch(newGymName));

  function createGym() {
    const gym: GymOption = { id: `nuevo-${Date.now()}`, name: newGymName, address: '', city: '' };
    setGyms((current) => [gym, ...current]);
    setGymId(gym.id);
    setGymQuery('');
  }

  const { title, subtitle } = STEPS[step] ?? STEPS[0];

  return (
    <FormScreen>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`Paso ${step + 1} de ${STEPS.length}`}
        accessibilityValue={{ min: 1, max: STEPS.length, now: step + 1 }}
        style={styles.progress}
      >
        {STEPS.map((item, index) => (
          <View key={item.title} style={[styles.bar, index <= step && styles.barDone]} />
        ))}
      </View>
      <Text variant="label" tone="amber">
        Paso {step + 1} de {STEPS.length}
      </Text>

      <BackHeader title={title} subtitle={subtitle} hideBack={step === 0} onBack={goBack} />

      {step === 0 ? (
        <>
          <View style={styles.profile}>
            <Avatar name={displayName || user?.username || '?'} size={96} ring />
            {user ? <Text tone="secondary">@{user.username}</Text> : null}
          </View>
          <FormField
            control={control}
            name="displayName"
            label="Tu nombre"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => void next()}
          />
        </>
      ) : null}

      {step === 1 ? (
        <>
          <TextField
            label="Busca tu gym"
            value={gymQuery}
            onChangeText={setGymQuery}
            placeholder="Nombre, dirección o ciudad"
            autoCorrect={false}
            returnKeyType="search"
          />
          <View accessibilityRole="radiogroup" style={styles.list}>
            {results.map((gym) => (
              <GymRow
                key={gym.id}
                gym={gym}
                selected={gym.id === gymId}
                onPress={() => setGymId(gym.id)}
              />
            ))}
            {canCreateGym ? <CreateGymRow name={newGymName} onPress={createGym} /> : null}
          </View>
          <Text variant="bodySm" tone="tertiary">
            Por ahora es una lista de prueba: el check-in en tu gym llega pronto.
          </Text>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <SegmentedControl
            options={GOAL_OPTIONS}
            value={String(weeklyGoal)}
            onChange={(value) => setValue('weeklyGoal', Number(value), { shouldValidate: true })}
          />
          <Text variant="stat" style={styles.center}>
            {weeklyGoal} días por semana
          </Text>
          <Card>
            <Text tone="secondary">
              Tu racha sigue viva mientras puedas cumplir tu meta de la semana: un día de descanso
              no la corta. Puedes cambiarla cuando quieras desde Ajustes.
            </Text>
          </Card>
        </>
      ) : null}

      {step === 3 ? (
        <FormField
          control={control}
          name="bodyweight"
          label="Peso corporal (opcional)"
          placeholder="72,5"
          keyboardType="decimal-pad"
          suffix="kg"
          returnKeyType="done"
          onSubmitEditing={() => void next()}
        />
      ) : null}

      <View style={styles.spacer} />

      {formState.errors.root ? (
        <Text variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
          {formState.errors.root.message}
        </Text>
      ) : null}
      <PrimaryButton
        label={step < LAST_STEP ? 'Siguiente' : save.isPending ? 'Guardando…' : 'Terminar'}
        disabled={save.isPending}
        onPress={() => void next()}
      />
      {step === 0 ? (
        <TextLink
          label="Usar otra cuenta"
          tone="secondary"
          onPress={() => void signOutEverywhere()}
        />
      ) : null}
      {step === 1 ? (
        <TextLink
          label="Lo elijo después"
          tone="secondary"
          onPress={() => {
            setGymId(null);
            setStep(2);
          }}
        />
      ) : null}
    </FormScreen>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  progress: { flexDirection: 'row', gap: space.xs },
  bar: { flex: 1, height: 4, borderRadius: radius.pill, backgroundColor: colors.track },
  barDone: { backgroundColor: colors.fire },
  profile: { alignItems: 'center', gap: space.sm },
  list: { gap: space.sm },
  center: { textAlign: 'center' },
  spacer: { flex: 1 },
}));
