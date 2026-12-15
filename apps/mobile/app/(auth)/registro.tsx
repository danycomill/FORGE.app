import { authErrorCodes, registerRequestSchema } from '@forge/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';

import { authApi } from '@/features/auth/auth-api';
import { ApiRequestError } from '@/lib/api';
import { errorMessage, FormField, formErrorMap } from '@/lib/forms';
import { useSession } from '@/lib/session';
import { BackHeader } from '@/ui/back-header';
import { FormScreen } from '@/ui/form-screen';
import { PrimaryButton } from '@/ui/primary-button';
import { Text } from '@/ui/text';
import { TextLink } from '@/ui/text-link';

/** Registro: nombre, usuario, email y contraseña. Al crear la cuenta sigue el onboarding. */
export default function RegistroScreen() {
  const setAuth = useSession((state) => state.setAuth);
  const { control, handleSubmit, setError, setFocus, formState } = useForm({
    resolver: zodResolver(registerRequestSchema, { error: formErrorMap }),
    defaultValues: { displayName: '', username: '', email: '', password: '' },
  });

  const register = useMutation({
    mutationFn: authApi.register,
    // Con la sesión guardada, el guard de rutas lleva al onboarding.
    onSuccess: (auth) => setAuth(auth),
    onError: (error) => {
      if (error instanceof ApiRequestError && error.code === authErrorCodes.usernameTaken) {
        setError('username', { message: error.message }, { shouldFocus: true });
      } else if (
        error instanceof ApiRequestError &&
        error.code === authErrorCodes.accountUnavailable
      ) {
        setError('email', { message: error.message }, { shouldFocus: true });
      } else {
        setError('root', { message: errorMessage(error) });
      }
    },
  });

  const submit = handleSubmit((values) => register.mutate(values));

  return (
    <FormScreen>
      <BackHeader title="Crea tu cuenta" subtitle="En un minuto estás listo para entrenar." />
      <FormField
        control={control}
        name="displayName"
        label="Tu nombre"
        placeholder="Ana Gómez"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => setFocus('username')}
      />
      <FormField
        control={control}
        name="username"
        label="Usuario"
        placeholder="ana.fit"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => setFocus('email')}
      />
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
        placeholder="Al menos 8 caracteres"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
      />
      {formState.errors.root ? (
        <Text variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
          {formState.errors.root.message}
        </Text>
      ) : null}
      <PrimaryButton
        label={register.isPending ? 'Creando tu cuenta…' : 'Crear cuenta'}
        disabled={register.isPending}
        onPress={() => void submit()}
      />
      <TextLink label="Ya tengo cuenta" onPress={() => router.replace('/login')} />
    </FormScreen>
  );
}
