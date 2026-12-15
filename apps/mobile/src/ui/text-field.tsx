import { Eye, EyeOff } from 'lucide-react-native';
import { useState, type Ref } from 'react';
import {
  Pressable,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { Text } from './text';
import { fonts, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

type TextFieldProps = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label: string;
  /** Mensaje de error debajo del campo; también pinta el borde. */
  error?: string;
  /** Texto fijo a la derecha, por ejemplo `kg`. */
  suffix?: string;
  ref?: Ref<TextInputInstance>;
};

/** Campo de texto oscuro con label, error y ojo para mostrar la contraseña (docs/16 §8). */
export function TextField({
  label,
  error,
  suffix,
  secureTextEntry,
  onFocus,
  onBlur,
  ref,
  ...inputProps
}: TextFieldProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <View style={styles.root}>
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <View style={[styles.box, focused && styles.focused, error ? styles.invalid : null]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.fire}
          secureTextEntry={secureTextEntry ? hidden : false}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={styles.input}
          {...inputProps}
        />
        {suffix ? (
          <Text tone="secondary" style={styles.suffix}>
            {suffix}
          </Text>
        ) : null}
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            hitSlop={8}
            onPress={() => setHidden((value) => !value)}
            style={styles.eye}
          >
            {hidden ? (
              <Eye
                color={colors.textSecondary}
                size={size.icon - 4}
                strokeWidth={size.iconStroke}
              />
            ) : (
              <EyeOff
                color={colors.textSecondary}
                size={size.icon - 4}
                strokeWidth={size.iconStroke}
              />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="bodySm" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { gap: space.sm },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: space.lg,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  focused: { borderColor: colors.flame },
  invalid: { borderColor: colors.danger },
  input: {
    flex: 1,
    paddingVertical: space.md,
    color: colors.text,
    fontFamily: fonts.text,
    fontSize: 16,
  },
  suffix: { marginLeft: space.sm },
  eye: { marginLeft: space.sm },
}));
