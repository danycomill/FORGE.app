import { loginRequestSchema } from '@forge/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';

import { authApi } from '@/features/auth/auth-api';
import { errorMessage, FormField, formErrorMap } from '@/lib/forms';
import { useSession } from '@/lib/session';
import { BackHeader } from '@/ui/back-header';
import { FormScreen } from '@/ui/form-screen';
import { PrimaryButton } from '@/ui/primary-button';
import { Text } from '@/ui/text';
import { TextLink } from '@/ui/text-link';

/** Login con email y contraseña. */
export default function LoginScreen() {
  const setAuth = useSession((state) => state.setAuth);
  const { control, handleSubmit, setError, setFocus, formState } = useForm({
    resolver: zodResolver(loginRequestSchema, { error: formErrorMap }),
    defaultValues: { email: '', password: '' },
  });

  const login = useMutation({
    mutationFn: authApi.login,
    onSuccess: (auth) => setAuth(auth),
    // Credenciales incorrectas, demasiados intentos o sin conexión: el mensaje va abajo del
    // formulario, porque no se sabe cuál de los dos campos está mal.
    onError: (error) => setError('root', { message: errorMessage(error) }),
  });

  const submit = handleSubmit((values) => login.mutate(values));

  return (
    <FormScreen>
      <BackHeader title="Hola de nuevo" subtitle="Entra para seguir con tu racha." />
      <FormField
        control={control}
        name="email"
        label="Email"
        placeholder="ana@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => setFocus('password')}
      />
      <FormField
        control={control}
        name="password"
        label="Contraseña"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
      />
      {formState.errors.root ? (
        <Text variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
          {formState.errors.root.message}
        </Text>
      ) : null}
      <PrimaryButton
        label={login.isPending ? 'Entrando…' : 'Entrar'}
        disabled={login.isPending}
        onPress={() => void submit()}
      />
      <TextLink label="Crear cuenta" onPress={() => router.replace('/registro')} />
    </FormScreen>
  );
}
