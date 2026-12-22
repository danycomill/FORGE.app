import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { Text } from './text';
import { radius, space, type } from './theme';
import { makeStyles, useTheme } from './theme-provider';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Mensaje de error del campo: pinta el borde de `danger` y se lee debajo. */
  error?: string;
  /** Texto de ayuda cuando no hay error. */
  hint?: string;
};

/** Input oscuro del design system (docs/16 §8): label arriba, borde naranja al enfocar. */
export function TextField({ label, error, hint, onFocus, onBlur, ...props }: TextFieldProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textTertiary}
        selectionColor={colors.fire}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          props.multiline && styles.multiline,
          focused && styles.focused,
          error ? styles.invalid : null,
        ]}
        {...props}
      />
      {error ? (
        <Text variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="bodySm" tone="tertiary">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  field: {
    gap: space.sm,
  },
  input: {
    ...type.body,
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  multiline: {
    minHeight: 96,
    paddingVertical: space.md + 2,
    textAlignVertical: 'top',
  },
  focused: {
    borderColor: colors.fire,
  },
  invalid: {
    borderColor: colors.danger,
  },
}));
