import { loginRequestSchema } from '@forge/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet } from 'react-native';

import { fieldForApiError } from '@/lib/form-errors';
import { useSession } from '@/lib/session';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { space } from '@/ui/theme';

export default function LoginScreen() {
  const login = useSession((state) => state.login);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login(values);
    } catch (error) {
      const { field, message } = fieldForApiError(error);
      setError(field === 'username' ? 'root' : field, { message });
    }
  });

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen withTabBar={false} scroll>
        <Text variant="title">Entra a FORGE</Text>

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
              secureTextEntry
              autoComplete="current-password"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.password && (errors.password.message ?? 'Escribe tu contraseña.')}
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
            />
          )}
        />

        {errors.root ? <Text tone="danger">{errors.root.message}</Text> : null}

        <PrimaryButton
          label={isSubmitting ? 'Entrando…' : 'Entrar'}
          onPress={() => void onSubmit()}
          disabled={isSubmitting}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/registro')}
          style={styles.link}
        >
          <Text variant="cardTitle" tone="secondary">
            Crear cuenta
          </Text>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  link: { alignItems: 'center', paddingVertical: space.md },
});
