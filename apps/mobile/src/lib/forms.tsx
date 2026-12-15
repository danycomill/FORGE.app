import type { ComponentProps } from 'react';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import type { z } from 'zod';

import { TextField } from '@/ui/text-field';

import { ApiRequestError } from './api';

/**
 * Mensajes en español para los errores de zod que no traen mensaje propio. Los schemas de
 * `packages/shared` que sí lo traen (usuario, contraseña) tienen prioridad sobre estos.
 * Uso: `zodResolver(schema, { error: formErrorMap })`.
 */
export function formErrorMap(issue: z.core.$ZodRawIssue): string | undefined {
  switch (issue.code) {
    case 'invalid_format':
      return issue.format === 'email' ? 'Escribe un email válido.' : 'Revisa el formato.';
    case 'too_small':
      if (issue.origin === 'string') {
        return Number(issue.minimum) <= 1
          ? 'Completa este campo.'
          : `Usa al menos ${String(issue.minimum)} caracteres.`;
      }
      return `El mínimo es ${String(issue.minimum)}.`;
    case 'too_big':
      return issue.origin === 'string'
        ? `Usa como máximo ${String(issue.maximum)} caracteres.`
        : `El máximo es ${String(issue.maximum)}.`;
    case 'not_multiple_of':
      return 'Usa como máximo 2 decimales.';
    case 'invalid_type':
      return 'Completa este campo.';
    default:
      return undefined;
  }
}

/** Mensaje para mostrar debajo de un formulario cuando el error no es de un campo puntual. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiRequestError ? error.message : 'Algo salió mal. Intenta de nuevo.';
}

type FormFieldProps<T extends FieldValues, TTransformed> = {
  /** El `control` de `useForm`. `TTransformed` es lo que deja el schema después de validar. */
  control: Control<T, unknown, TTransformed>;
  name: Path<T>;
} & Omit<ComponentProps<typeof TextField>, 'value' | 'onChangeText' | 'onBlur' | 'error' | 'ref'>;

/** `TextField` conectado a react-hook-form: el error de validación aparece debajo del campo. */
export function FormField<T extends FieldValues, TTransformed = T>({
  control,
  name,
  ...props
}: FormFieldProps<T, TTransformed>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...props}
          ref={field.ref}
          value={typeof field.value === 'string' ? field.value : ''}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
