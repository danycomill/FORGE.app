import { Pressable } from 'react-native';

import { Text, type TextTone } from './text';
import { space } from './theme';
import { makeStyles } from './theme-provider';

type TextLinkProps = {
  label: string;
  onPress: () => void;
  tone?: TextTone;
  disabled?: boolean;
};

/** Acción de texto, sin fondo: "Ya tengo cuenta", "Saltar", "Cerrar sesión". */
export function TextLink({ label, onPress, tone = 'amber', disabled = false }: TextLinkProps) {
  const styles = useStyles();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.link, (pressed || disabled) && styles.dim]}
    >
      <Text variant="cardTitle" tone={tone}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles(() => ({
  link: { alignSelf: 'center', paddingVertical: space.sm },
  dim: { opacity: 0.6 },
}));
