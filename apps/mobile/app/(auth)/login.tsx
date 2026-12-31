import { loginRequestSchema } from '@forge/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';

import { fieldForApiError } from '@/lib/form-errors';
import { useSession } from '@/lib/session';
import { BackLink } from '@/ui/back-link';
import { TextLink } from '@/ui/buttons';
import { Brasa } from '@/ui/brasa';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';

export default function LoginScreen() {
  // La brasa cierra los ojos mientras se escribe la contraseña.
  const [secret, setSecret] = useState(false);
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
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <Screen withTabBar={false} scroll sky="ember">
        <BackLink />
        <Brasa playful size={104} heat="hot" mood={secret ? 'asleep' : 'calm'} />
        <ScreenHeader title="Entra a FORGE" />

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
              onFocus={() => setSecret(true)}
              autoComplete="current-password"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={() => {
                setSecret(false);
                field.onBlur();
              }}
              error={errors.password && (errors.password.message ?? 'Escribe tu contraseña.')}
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
            />
          )}
        />

        {errors.root ? <Text tone="danger">{errors.root.message}</Text> : null}

        <PrimaryButton
          heat
          label={isSubmitting ? 'Entrando…' : 'Entrar'}
          onPress={() => void onSubmit()}
          busy={isSubmitting}
        />
        <View style={styles.link}>
          <TextLink label="Crear cuenta" onPress={() => router.replace('/registro')} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  link: { alignItems: 'center' },
});
