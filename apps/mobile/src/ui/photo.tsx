import { ImageOff, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './buttons';
import { iconSize, radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Ancho de la foto de un comentario. */
const COMMENT_WIDTH = 180;

type PhotoProps = {
  uri: string;
  /** "Foto de Ana". */
  label: string;
  /** La de un comentario es más chica que la de una publicación. */
  small?: boolean;
  /** Un toque la abre entera. En el feed no: ahí el toque es de la card. */
  zoom?: boolean;
  /** De borde a borde de la pantalla, sin margen ni esquinas. */
  bleed?: boolean;
};

/** Una foto recortada a 4:5; con `zoom`, un toque la muestra entera (docs/16 §6). */
export function Photo({ uri, label, small = false, zoom = false, bleed = false }: PhotoProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const frame = [styles.frame, small && styles.small, bleed && styles.bleed];

  const image = failed ? (
    <View accessible accessibilityLabel={`${label}, no se pudo cargar`} style={styles.failed}>
      <ImageOff color={colors.textSecondary} size={iconSize.empty} />
    </View>
  ) : (
    <Image
      source={{ uri }}
      accessible={!zoom}
      accessibilityLabel={label}
      accessibilityIgnoresInvertColors
      resizeMode="cover"
      onError={() => setFailed(true)}
      style={styles.fill}
    />
  );

  if (!zoom || failed) return <View style={frame}>{image}</View>;
  return (
    <>
      <Touch
        sink="row"
        accessibilityRole="imagebutton"
        accessibilityLabel={label}
        accessibilityHint="La abre entera"
        onPress={() => setOpen(true)}
        style={frame}
      >
        {image}
      </Touch>
      <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.viewer}>
          <Image
            source={{ uri }}
            accessible
            accessibilityLabel={label}
            accessibilityIgnoresInvertColors
            resizeMode="contain"
            style={styles.fill}
          />
          <View style={[styles.close, { top: insets.top + space.md }]}>
            <IconButton
              floating
              icon={X}
              accessibilityLabel="Cerrar"
              onPress={() => setOpen(false)}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  frame: {
    width: '100%',
    aspectRatio: 4 / 5,
    overflow: 'hidden',
    borderRadius: radius.control,
    backgroundColor: colors.control,
  },
  bleed: { width: 'auto', marginHorizontal: -space.xl, borderRadius: 0 },
  small: { width: COMMENT_WIDTH, marginTop: space.xs },
  fill: { width: '100%', height: '100%' },
  failed: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  viewer: { flex: 1, backgroundColor: colors.bg },
  close: { position: 'absolute', right: space.xl },
}));
