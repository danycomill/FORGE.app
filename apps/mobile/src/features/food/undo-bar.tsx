import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { timings } from '@/ui/motion';
import { Text } from '@/ui/text';
import { radius, shadow, size, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

import { useDraft } from './draft';

const VISIBLE_MS = 5000;

/** "Anotaste Manzana · Deshacer", abajo y por unos segundos. */
export function UndoBar() {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const notice = useDraft((s) => s.notice);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => useDraft.setState({ notice: null }), VISIBLE_MS);
    return () => clearTimeout(id);
  }, [notice]);
  if (!notice) return null;
  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom: bottom + space.lg }]}>
      <Animated.View
        key={notice.message}
        entering={FadeInDown.duration(timings.enter.duration)}
        exiting={FadeOutDown.duration(timings.exit.duration)}
        accessibilityLiveRegion="polite"
        style={styles.bar}
      >
        <Text variant="label" tone="onInk" numberOfLines={2} style={styles.message}>
          {notice.message}
        </Text>
        <Touch
          accessibilityRole="button"
          onPress={() => {
            notice.undo();
            useDraft.setState({ notice: null });
          }}
          style={styles.undo}
        >
          <Text variant="label" tone="onInk" style={styles.underline}>
            Deshacer
          </Text>
        </Touch>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  place: { position: 'absolute', left: space.xl, right: space.xl },
  bar: {
    minHeight: size.cta,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.xl,
    paddingRight: space.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    boxShadow: shadow.float,
  },
  message: { flex: 1 },
  undo: { minHeight: size.touch, justifyContent: 'center', paddingHorizontal: space.md },
  underline: { textDecorationLine: 'underline' },
}));
