import type { Post } from '@forge/shared';
import { router } from 'expo-router';
import { ImagePlus, PenLine, Share, Trash2, type LucideIcon } from 'lucide-react-native';

import { ask } from '@/lib/dialog';
import { useDeletePost } from '@/lib/feed';
import { errorMessage } from '@/lib/query';
import { BottomSheet } from '@/ui/feedback';
import { Text } from '@/ui/text';
import { iconSize, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';

type PostMenuProps = {
  post: Post;
  visible: boolean;
  onClose: () => void;
  onError: (message: string) => void;
  onDeleted?: () => void;
};

/** Lo que puedo hacer con una publicación mía. */
export function PostMenu({ post, visible, onClose, onError, onDeleted }: PostMenuProps) {
  const remove = useDeletePost(post.id);
  const { workout } = post;

  const go = (action: () => void) => () => {
    onClose();
    action();
  };
  const onDelete = () =>
    ask('¿Borrar la publicación?', 'Se borran la foto y sus comentarios.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () =>
          remove.mutate(undefined, {
            onSuccess: onDeleted,
            onError: (reason) => onError(errorMessage(reason)),
          }),
      },
    ]);

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Option
        icon={workout && !post.imageUrl ? ImagePlus : PenLine}
        label={workout && !post.imageUrl ? 'Sumar una foto' : 'Editar foto y texto'}
        onPress={go(() => router.push(`/publicacion/editar/${post.id}`))}
      />
      {workout ? (
        <Option
          icon={Share}
          label="Compartir como historia"
          onPress={go(() => router.push(`/compartir/${workout.workoutId}`))}
        />
      ) : null}
      {post.type === 'photo' ? (
        <Option danger icon={Trash2} label="Borrar la publicación" onPress={go(onDelete)} />
      ) : null}
    </BottomSheet>
  );
}

type OptionProps = { icon: LucideIcon; label: string; onPress: () => void; danger?: boolean };

function Option({ icon: Icon, label, onPress, danger = false }: OptionProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Touch sink="row" accessibilityRole="button" onPress={onPress} style={styles.option}>
      <Icon color={danger ? colors.danger : colors.text} size={iconSize.button} />
      <Text variant="cardTitle" tone={danger ? 'danger' : 'primary'}>
        {label}
      </Text>
    </Touch>
  );
}

const useStyles = makeStyles(() => ({
  option: { minHeight: size.cta, flexDirection: 'row', alignItems: 'center', gap: space.lg },
}));
