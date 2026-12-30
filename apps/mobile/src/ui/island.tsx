import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';

import { Emblem, type EmblemName } from './emblem';
import { Text } from './text';
import { islandColors, radius, shadow, size, space } from './theme';
import { makeStyles } from './theme-provider';
import { Touch } from './touch';

/** Lo que ocupa sobre la barra de tabs, con su separación. */
export const ISLAND_SPACE = size.cta + space.sm;

type IslandProps = {
  object: EmblemName;
  title: string;
  detail: string;
  /** El reloj o la distancia. */
  value: string;
  /** De 0 a 1: cuánto falta del descanso. */
  left?: number;
  /** Un botón a la derecha: "Saltar". */
  action?: ReactNode;
  accessibilityLabel: string;
  onPress: () => void;
};

/** Lo que está en curso, siempre a mano: negra en los dos temas, como la isla del teléfono. */
export function Island({
  object,
  title,
  detail,
  value,
  left,
  action,
  accessibilityLabel,
  onPress,
}: IslandProps) {
  const styles = useStyles();
  return (
    <Animated.View
      entering={FadeInDown.springify().damping(20).reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.duration(140).reduceMotion(ReduceMotion.System)}
      style={styles.island}
    >
      {left === undefined ? null : (
        <View style={[styles.left, { width: `${Math.round(left * 100)}%` }]} />
      )}
      <Touch
        sink="row"
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={styles.main}
      >
        <Emblem bare name={object} size={34} />
        <View style={styles.words}>
          <Text variant="cardTitle" numberOfLines={1} style={styles.ink}>
            {title}
          </Text>
          <Text variant="caption" numberOfLines={1} style={styles.soft}>
            {detail}
          </Text>
        </View>
        <Text variant="stat" style={styles.ink}>
          {value}
        </Text>
      </Touch>
      {action}
    </Animated.View>
  );
}

export function IslandAction({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Touch accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Text variant="label" style={styles.actionInk}>
        {label}
      </Text>
    </Touch>
  );
}

const useStyles = makeStyles(() => ({
  island: {
    height: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: islandColors.edge,
    backgroundColor: islandColors.bg,
    boxShadow: shadow.float,
  },
  // El descanso se vacía de derecha a izquierda.
  left: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: islandColors.rest,
  },
  main: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
  },
  words: { flex: 1 },
  ink: { color: islandColors.ink },
  soft: { color: islandColors.soft },
  action: {
    minHeight: size.touch,
    justifyContent: 'center',
    marginRight: space.xs + 1,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: islandColors.action,
  },
  actionInk: { color: islandColors.actionInk },
}));
