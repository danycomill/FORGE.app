import { View } from 'react-native';

import { Drawing } from './drawing';
import { emblems, type EmblemName } from './emblem-art';
import { useTheme } from './theme-provider';

export type { EmblemName };

type EmblemProps = {
  name: EmblemName;
  size?: number;
  /** Sin su color detrás: el dibujo solo, más grande. */
  bare?: boolean;
};

/** Un dibujo sobre su color. Lo que quiere decir va siempre escrito al lado. */
export function Emblem({ name, size = 48, bare = false }: EmblemProps) {
  const { colors } = useTheme();
  const { paper, strokes } = emblems[name];
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        { width: size, height: size, alignItems: 'center', justifyContent: 'center' },
        !bare && { borderRadius: size * 0.32, backgroundColor: colors[paper] },
      ]}
    >
      <Drawing strokes={strokes} size={bare ? size : size * 0.72} />
    </View>
  );
}
