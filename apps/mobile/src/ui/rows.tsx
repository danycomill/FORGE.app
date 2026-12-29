import { Children, type ReactNode } from 'react';
import { View } from 'react-native';

import { makeStyles } from './theme-provider';

/** Filas una debajo de la otra, separadas por una línea. Sin cajas: es una lista. */
export function Rows({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return (
    <View>
      {Children.toArray(children).map((row, index) => (
        <View key={index} style={index > 0 && styles.divided}>
          {row}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  divided: { borderTopWidth: 1, borderTopColor: colors.border },
}));
