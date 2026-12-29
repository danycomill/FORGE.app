import { ChevronRight } from 'lucide-react-native';
import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

import { Forged, type ForgedName } from './forged';
import { Text } from './text';
import { iconSize, radius, size, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

type SettingsGroupProps = {
  title?: string;
  /** Lo que hay que saber de estas opciones, debajo. */
  footer?: string;
  children: ReactNode;
};

/** Opciones que van juntas, sobre una sola superficie (Ajustes). */
export function SettingsGroup({ title, footer, children }: SettingsGroupProps) {
  const styles = useStyles();
  return (
    <View style={styles.group}>
      {title ? (
        <Text variant="label" tone="secondary" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View style={styles.surface}>
        {Children.toArray(children).map((row, index) => (
          <View key={index} style={index > 0 && styles.divided}>
            {row}
          </View>
        ))}
      </View>
      {footer ? (
        <Text variant="bodySm" tone="secondary">
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

type SettingsRowProps = {
  title: string;
  detail?: string;
  /** Un objeto del taller, de acero. */
  object?: ForgedName;
  /** En lugar del ícono: un avatar. */
  left?: ReactNode;
  /** En lugar de la flecha: un interruptor. */
  right?: ReactNode;
  onPress?: () => void;
  role?: 'button' | 'link';
  danger?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

const TILE = 48;

export function SettingsRow({
  title,
  detail,
  object,
  left,
  right,
  onPress,
  role = 'button',
  danger = false,
  disabled,
  accessibilityLabel,
}: SettingsRowProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const content = (
    <>
      {left ??
        (object ? (
          <View style={styles.tile}>
            <Forged name={object} size={TILE * 0.8} />
          </View>
        ) : null)}
      <View style={styles.text}>
        <Text variant="cardTitle" tone={danger ? 'danger' : 'primary'}>
          {title}
        </Text>
        {detail ? (
          <Text variant="bodySm" tone="secondary">
            {detail}
          </Text>
        ) : null}
      </View>
      {right ??
        (onPress && !danger ? (
          <ChevronRight color={colors.textTertiary} size={iconSize.row} />
        ) : null)}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Touch
      sink="row"
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={styles.row}
    >
      {content}
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  group: { gap: space.sm },
  surface: {
    paddingHorizontal: space.lg,
    borderRadius: radius.surface,
    backgroundColor: colors.surface,
  },
  divided: { borderTopWidth: 1, borderTopColor: colors.border },
  row: {
    minHeight: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
  },
  tile: {
    width: TILE,
    height: TILE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.anvil,
  },
  text: { flex: 1, gap: 2 },
}));
