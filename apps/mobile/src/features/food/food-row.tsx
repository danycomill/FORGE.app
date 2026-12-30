import { entryNutrition, type Food, type FoodEntry } from '@forge/shared';
import { Check, Plus } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Image, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { springs } from '@/ui/motion';
import { Text } from '@/ui/text';
import { iconSize, iconStroke, radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

import { foodArt } from './food-art';
import { amountLabel, foodLook, useEnergy } from './labels';

/** El alimento de un vistazo: la foto del producto, o qué es sobre su color. */
export function FoodTile({ food, size: side = 48 }: { food: Food; size?: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [failed, setFailed] = useState(false);
  const { icon: Icon, ink, paper } = foodLook(food);
  const art = food.source === 'recipe' || food.source === 'quick' ? null : foodArt(food.name);
  const photo = food.imageUrl && !failed ? food.imageUrl : null;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.tile,
        {
          width: side,
          height: side,
          borderRadius: side * 0.32,
          // Las fotos de productos vienen con fondo blanco.
          backgroundColor: photo ? '#FFFFFF' : colors[art?.paper ?? paper],
        },
      ]}
    >
      {photo ? (
        <Image
          source={{ uri: photo }}
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          onError={() => setFailed(true)}
          style={{ width: side * 0.88, height: side * 0.88 }}
        />
      ) : art ? (
        <Svg width={side * 0.72} height={side * 0.72} viewBox="0 0 48 48">
          {art.strokes.map(([color, d, width]) =>
            width ? (
              <Path
                key={d}
                d={d}
                stroke={color}
                strokeWidth={width}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ) : (
              <Path key={color + d} d={d} fill={color} />
            ),
          )}
        </Svg>
      ) : (
        <Icon color={colors[ink]} size={side * 0.46} strokeWidth={iconStroke.regular} />
      )}
    </View>
  );
}

type FoodRowProps = {
  food: Food;
  /** Cuánto: decide las calorías que se muestran. */
  amount: number;
  onPress: () => void;
  right?: ReactNode;
};

/** Un alimento en una lista. */
export function FoodRow({ food, amount, onPress, right }: FoodRowProps) {
  const styles = useStyles();
  const energy = useEnergy();
  const { kcal } = entryNutrition({ food, amount } as FoodEntry);
  const detail = [food.brand, amountLabel(food, amount)].filter(Boolean).join(' · ');
  return (
    <View style={styles.row}>
      <Touch
        sink="row"
        accessibilityRole="button"
        accessibilityLabel={`${food.name}, ${detail}, ${energy.full(kcal)}`}
        onPress={onPress}
        style={styles.main}
      >
        <FoodTile food={food} />
        <View style={styles.text}>
          <Text variant="cardTitle" numberOfLines={1}>
            {food.name}
          </Text>
          <Text variant="bodySm" tone="secondary" numberOfLines={1}>
            {detail}
          </Text>
        </View>
        <Text variant="value">{energy.show(kcal)}</Text>
      </Touch>
      {right}
    </View>
  );
}

/** Suma sin abrir nada. Al sumar queda el tilde. */
export function AddButton({
  added,
  label,
  onPress,
}: {
  added: boolean;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const Icon = added ? Check : Plus;
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      style={[styles.add, added && styles.added]}
    >
      <Animated.View
        key={String(added)}
        entering={ZoomIn.springify().stiffness(springs.pop.stiffness)}
      >
        <Icon
          color={added ? colors.live : colors.text}
          size={iconSize.row}
          strokeWidth={iconStroke.bold}
        />
      </Animated.View>
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  main: {
    flex: 1,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
  },
  text: { flex: 1 },
  add: {
    width: size.touch - space.sm,
    height: size.touch - space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.control,
  },
  added: { backgroundColor: colors.liveSurface },
}));
