import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Un grupo de componentes del catálogo, con su título. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  section: { gap: space.md, paddingTop: space.xl },
}));
