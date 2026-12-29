import { useState } from 'react';
import type { AlertButton } from 'react-native';
import { View } from 'react-native';

import { useDialog, type Question } from '@/lib/dialog';

import { LightButton } from './buttons';
import { BottomSheet } from './feedback';
import { CapsuleButton, PrimaryButton } from './primary-button';
import { space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/** Dibuja lo que pregunta `ask`: confirmaciones y menús, siempre desde abajo y a mano del pulgar. */
export function DialogHost() {
  const { colors } = useTheme();
  const styles = useStyles();
  const question = useDialog((s) => s.question);
  // Mientras la hoja se va, sigue mostrando lo que decía.
  const [shown, setShown] = useState<Question | null>(null);
  if (question && question !== shown) setShown(question);

  const current = question ?? shown;
  const choose = (button?: AlertButton) => {
    useDialog.setState({ question: null });
    button?.onPress?.();
  };
  const cancel = current?.buttons.find(({ style }) => style === 'cancel');

  return (
    <BottomSheet
      visible={question !== null}
      onClose={() => choose(cancel)}
      title={current?.title}
      message={current?.message}
    >
      <View style={styles.list}>
        {current?.buttons.map((button) => {
          if (button === cancel) return null;
          const props = { label: button.text ?? '', onPress: () => choose(button) };
          return button.style === 'destructive' ? (
            <CapsuleButton
              key={button.text}
              {...props}
              background={colors.dangerSurface}
              tint={colors.danger}
              tone="danger"
            />
          ) : (
            <PrimaryButton key={button.text} {...props} />
          );
        })}
        {cancel ? (
          <LightButton label={cancel.text ?? 'Cancelar'} onPress={() => choose(cancel)} />
        ) : null}
      </View>
    </BottomSheet>
  );
}

const useStyles = makeStyles(() => ({ list: { gap: space.sm, paddingTop: space.sm } }));
