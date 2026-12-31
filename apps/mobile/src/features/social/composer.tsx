import { postTextMaxLength } from '@forge/shared';
import { ImagePlus, X } from 'lucide-react-native';
import { TextInput, View } from 'react-native';

import { useSession } from '@/lib/session';
import { Avatar } from '@/ui/avatar';
import { IconButton } from '@/ui/buttons';
import { Photo } from '@/ui/photo';
import { Text } from '@/ui/text';
import { iconSize, shadow, radius, size, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

/** Arriba del feed: lo primero que se puede hacer en Social es contar lo tuyo. */
export function ComposerBar({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const user = useSession((s) => s.user);
  return (
    <Touch
      sink="row"
      accessibilityRole="button"
      accessibilityLabel="Publicar una foto tuya con un texto"
      onPress={onPress}
      style={styles.bar}
    >
      <Avatar name={user?.displayName ?? 'Tú'} uri={user?.avatarUrl} size={42} />
      <Text tone="secondary" numberOfLines={1} style={styles.flex}>
        ¿Cómo te fue hoy?
      </Text>
      <View style={styles.photo}>
        <ImagePlus color={colors.onHeat} size={iconSize.row} />
        <Text variant="label" tone="onHeat">
          Foto
        </Text>
      </View>
    </Touch>
  );
}

type ComposerProps = {
  text: string;
  onChangeText: (text: string) => void;
  photo?: string;
  onPick: () => void;
  /** Sin esto la foto se puede cambiar, pero no quitar. */
  onRemove?: () => void;
  disabled?: boolean;
};

/** Escribir y ponerle una foto, tal como va a salir. */
export function Composer({ text, onChangeText, photo, onPick, onRemove, disabled }: ComposerProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const user = useSession((s) => s.user);
  return (
    <View style={styles.composer}>
      <View style={styles.author}>
        <Avatar name={user?.displayName ?? 'Tú'} uri={user?.avatarUrl} size={42} />
        <Text variant="cardTitle">{user?.displayName}</Text>
      </View>
      <TextInput
        accessibilityLabel="Texto"
        placeholder="¿Cómo te fue hoy?"
        placeholderTextColor={colors.textTertiary}
        selectionColor={colors.fire}
        multiline
        editable={!disabled}
        maxLength={postTextMaxLength}
        value={text}
        onChangeText={onChangeText}
        style={styles.input}
      />
      {photo ? (
        <View>
          <Photo uri={photo} label="Tu foto" zoom />
          <View style={styles.tools}>
            <IconButton
              floating
              icon={ImagePlus}
              accessibilityLabel="Cambiar la foto"
              disabled={disabled}
              onPress={onPick}
            />
            {onRemove ? (
              <IconButton
                floating
                icon={X}
                accessibilityLabel="Quitar la foto"
                disabled={disabled}
                onPress={onRemove}
              />
            ) : null}
          </View>
        </View>
      ) : (
        <Touch
          sink="row"
          accessibilityRole="button"
          disabled={disabled}
          onPress={onPick}
          style={styles.pick}
        >
          <View style={styles.pickIcon}>
            <ImagePlus color={colors.onHeat} size={iconSize.tab} />
          </View>
          <Text variant="cardTitle">Agregar una foto</Text>
        </Touch>
      )}
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  bar: {
    boxShadow: shadow.card,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.surface,
    backgroundColor: colors.surface,
  },
  photo: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    paddingHorizontal: space.lg,
    borderRadius: radius.control,
    backgroundColor: colors.heat,
  },
  composer: { gap: space.lg },
  author: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  input: {
    ...type.name,
    minHeight: 84,
    padding: 0,
    outlineWidth: 0,
    color: colors.text,
    textAlignVertical: 'top',
  },
  tools: {
    position: 'absolute',
    top: space.md,
    right: space.md,
    flexDirection: 'row',
    gap: space.sm,
  },
  pick: {
    aspectRatio: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    borderRadius: radius.surface,
    backgroundColor: colors.surface,
  },
  pickIcon: {
    width: size.cta,
    height: size.cta,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.heat,
  },
}));
