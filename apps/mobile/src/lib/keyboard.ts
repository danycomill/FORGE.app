import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** Alto del teclado mientras está abierto y 0 si está cerrado. */
export function useKeyboardHeight(): number {
  // Puede montarse con el teclado ya abierto: la lista de Buscar se rehace en cada búsqueda.
  const [height, setHeight] = useState(() => Keyboard.metrics?.()?.height ?? 0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}
