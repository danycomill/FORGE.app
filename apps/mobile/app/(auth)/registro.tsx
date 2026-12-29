import { registerRequestSchema } from '@forge/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { openURL } from 'expo-linking';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Pressable, StyleSheet } from 'react-native';

import { privacyUrl } from '@/lib/config';
import { fieldForApiError } from '@/lib/form-errors';
import { useSession } from '@/lib/session';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { space } from '@/ui/theme';

/** Registro: nombre, usuario, email y contraseña, validados con el schema de packages/shared. */
export default function RegistroScreen() {
  const register = useSession((state) => state.register);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerRequestSchema),
    defaultValues: { displayName: '', username: '', email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await register(values);
    } catch (error) {
      const { field, message } = fieldForApiError(error);
      setError(field, { message });
    }
  });

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <Screen withTabBar={false} scroll>
        <Text variant="title">Crea tu cuenta</Text>
        <Text tone="secondary">En menos de un minuto estás listo para entrenar.</Text>

        <Controller
          control={control}
          name="displayName"
          render={({ field }) => (
            <TextField
              label="Nombre"
              placeholder="Cómo te ven tus amigos"
              autoComplete="name"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.displayName && 'Escribe tu nombre (hasta 40 caracteres).'}
            />
          )}
        />
        <Controller
          control={control}
          name="username"
          render={({ field }) => (
            <TextField
              label="Usuario"
              placeholder="tu.usuario"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username-new"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.username?.message}
              hint="De 3 a 20: letras, números, punto o guion bajo."
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              label="Email"
              placeholder="tu@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.email && (errors.email.message ?? 'Revisa el email.')}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field }) => (
            <TextField
              label="Contraseña"
              placeholder="Al menos 8 caracteres"
              secureTextEntry
              autoComplete="new-password"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.password?.message}
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
            />
          )}
        />

        {errors.root ? <Text tone="danger">{errors.root.message}</Text> : null}

        <PrimaryButton
          label={isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
          onPress={() => void onSubmit()}
          disabled={isSubmitting}
        />
        <Text variant="bodySm" tone="secondary" style={styles.center}>
          Al crear tu cuenta aceptas cómo cuidamos tus datos.{' '}
          <Text
            variant="bodySm"
            tone="fire"
            accessibilityRole="link"
            onPress={() => void openURL(privacyUrl)}
          >
            Ver privacidad
          </Text>
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/login')}
          style={styles.link}
        >
          <Text variant="cardTitle" tone="secondary">
            Ya tengo cuenta
          </Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  link: { alignItems: 'center', paddingVertical: space.md },
});
