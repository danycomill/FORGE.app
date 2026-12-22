import { formatNumber, updateMeRequestSchema, type Me } from '@forge/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { router, useNavigation, usePreventRemove } from 'expo-router';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { parseBodyweight } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { useSession } from '@/lib/session';
import { useUpdateMe } from '@/lib/users';
import { Avatar } from '@/ui/avatar';
import { BackLink } from '@/ui/back-link';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { size, space } from '@/ui/theme';

const BIO_MAX = 160;

const emptyToNull = (text: string) => (text.trim() === '' ? null : text);

/** Los campos son texto y vacío borra el dato. El resto lo valida el contrato de `PATCH /me`. */
const formSchema = z
  .object({
    displayName: z.string(),
    bio: z.string().transform(emptyToNull),
    city: z.string().transform(emptyToNull),
    country: z.string().transform(emptyToNull),
    bodyweightKg: z.string().transform(parseBodyweight),
  })
  .pipe(
    updateMeRequestSchema.omit({ avatarUrl: true, timezone: true, weeklyGoal: true }).required(),
  );

/** Editar mi perfil (T-16): lo que ven los demás y el peso corporal, que es solo mío. */
export default function EditarPerfilScreen() {
  const user = useSession((s) => s.user);
  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader title="Tu perfil" />
        {/* Sin señal al abrir la app todavía no hay cuenta: aparece sola cuando vuelve. */}
        {user ? <ProfileForm user={user} /> : <Text tone="secondary">Esperando conexión…</Text>}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function ProfileForm({ user }: { user: Me }) {
  const navigation = useNavigation();
  const save = useUpdateMe();
  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      displayName: user.displayName,
      bio: user.bio ?? '',
      city: user.city ?? '',
      country: user.country ?? '',
      bodyweightKg: user.bodyweightKg === null ? '' : formatNumber(user.bodyweightKg, 2),
    },
  });

  usePreventRemove(isDirty && !save.isSuccess, ({ data }) =>
    Alert.alert('¿Salir sin guardar?', 'Se pierden los cambios de tu perfil.', [
      { text: 'Seguir editando', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]),
  );
  // Recién acá la pantalla ya no frena la salida.
  useEffect(() => {
    if (save.isSuccess) router.back();
  }, [save.isSuccess]);

  return (
    <>
      <View style={styles.avatar}>
        <Avatar name={user.displayName} uri={user.avatarUrl} size={size.avatarProfile} />
        <View style={styles.flex}>
          <Text variant="cardTitle">@{user.username}</Text>
          <Text variant="bodySm" tone="secondary">
            Pronto podrás subir tu foto. Por ahora usamos tus iniciales.
          </Text>
        </View>
      </View>

      <Controller
        control={control}
        name="displayName"
        render={({ field }) => (
          <TextField
            label="Nombre"
            autoComplete="name"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.displayName?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="bio"
        render={({ field }) => (
          <TextField
            label="Sobre ti"
            placeholder="Qué entrenas, qué buscas"
            multiline
            maxLength={BIO_MAX}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.bio?.message}
            hint={`${field.value.length} de ${BIO_MAX}`}
          />
        )}
      />
      <Controller
        control={control}
        name="city"
        render={({ field }) => (
          <TextField
            label="Ciudad"
            placeholder="Ej.: Bogotá"
            autoComplete="postal-address-locality"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.city?.message}
            hint="Con tu ciudad te comparas con la gente de cerca."
          />
        )}
      />
      <Controller
        control={control}
        name="country"
        render={({ field }) => (
          <TextField
            label="País"
            placeholder="Ej.: Colombia"
            autoComplete="postal-address-country"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.country?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="bodyweightKg"
        render={({ field }) => (
          <TextField
            label="Peso corporal (kg)"
            placeholder="Ej.: 75,5"
            keyboardType="decimal-pad"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.bodyweightKg?.message}
            hint="Nadie más lo ve. Es opcional."
          />
        )}
      />

      {save.error ? <Text tone="danger">{errorMessage(save.error)}</Text> : null}
      <PrimaryButton
        label={save.isPending ? 'Guardando…' : 'Guardar'}
        disabled={save.isPending || !isDirty}
        onPress={() => void handleSubmit((values) => save.mutate(values))()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  avatar: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
});
