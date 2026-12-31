import { formatNumber } from '@forge/shared';
import {
  ArrowUp,
  Ellipsis,
  ImagePlus,
  MessageCircle,
  Share,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { Image, Pressable, TextInput, View, type TextInputInstance } from 'react-native';

import { Avatar } from './avatar';
import { Skeleton } from './feedback';
import { Photo } from './photo';
import { useMediaSize } from './post-media';
import { SparkAction, SparkBurst } from './spark';
import { Text } from './text';
import { iconSize, radius, size, space, type } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Publicaciones y comentarios (docs/16-design-system.md §6): quién arriba, lo que hizo de borde a borde y el pie abajo. */

type Person = { name: string; uri?: string | null };

// ─── PostCard ───────────────────────────────────────────────────────────────────

/** Dos toques en menos de este tiempo son una chispa; uno solo abre la publicación. */
const DOUBLE_TAP_MS = 250;

type PostCardProps = {
  author: Person;
  /** "Entreno · hace 2 h · Iron Club Palermo". */
  detail: string;
  /** Con check-in en el gym. */
  verified?: boolean;
  /** Lo que escribió. */
  text?: string | null;
  /** De borde a borde: la foto o la portada. */
  media?: ReactNode;
  /** En su propia pantalla: el texto va entero. */
  full?: boolean;
  liked: boolean;
  likesCount: number;
  commentsCount: number;
  onAuthor: () => void;
  onLike: (liked: boolean) => void;
  /** Un toque en cualquier parte sin botón. Adentro de la publicación no hace falta. */
  onOpen?: () => void;
  onComments: () => void;
  /** Solo si se puede compartir como historia. */
  onShare?: () => void;
  /** Solo en las mías. */
  onMenu?: () => void;
  children?: ReactNode;
};

/** Una publicación: quién, cuándo y dónde, su contenido, las chispas y los comentarios. */
export function PostCard({
  author,
  detail,
  verified = false,
  text,
  media,
  full = false,
  liked,
  likesCount,
  commentsCount,
  onAuthor,
  onLike,
  onOpen,
  onComments,
  onShare,
  onMenu,
  children,
}: PostCardProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const lastTap = useRef(0);
  const opening = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [bursts, setBursts] = useState(0);

  useEffect(() => () => clearTimeout(opening.current), []);

  const onPress = () => {
    const now = Date.now();
    const isDouble = now - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = now;
    clearTimeout(opening.current);
    if (isDouble) {
      // El doble toque solo suma: para sacarlo está el botón.
      if (!liked) onLike(true);
      setBursts((count) => count + 1);
    } else if (onOpen) {
      opening.current = setTimeout(onOpen, DOUBLE_TAP_MS);
    }
  };

  // La card no es "accessible": con un lector de pantalla se llega a cada parte, y se abre desde los
  // comentarios.
  return (
    <Pressable accessible={false} onPress={onPress} style={styles.post}>
      <View style={styles.top}>
        <Touch
          sink="row"
          accessibilityRole="button"
          accessibilityLabel={[author.name, detail, verified ? 'verificado' : null]
            .filter(Boolean)
            .join(', ')}
          accessibilityHint="Abre su perfil"
          onPress={onAuthor}
          style={styles.author}
        >
          <Avatar name={author.name} uri={author.uri} size={46} />
          <View style={styles.flex}>
            <View style={styles.name}>
              <Text variant="cardTitle" numberOfLines={1} style={styles.shrink}>
                {author.name}
              </Text>
              {verified ? <ShieldCheck color={colors.live} size={iconSize.inline} /> : null}
            </View>
            <Text variant="bodySm" tone="secondary" numberOfLines={1}>
              {detail}
            </Text>
          </View>
        </Touch>
        {onMenu ? (
          <Touch
            accessibilityRole="button"
            accessibilityLabel="Más opciones"
            onPress={onMenu}
            style={styles.menu}
          >
            <Ellipsis color={colors.textSecondary} size={iconSize.button} />
          </Touch>
        ) : null}
      </View>

      {media ? (
        <View>
          {media}
          {bursts > 0 ? <SparkBurst key={bursts} /> : null}
        </View>
      ) : null}
      {/* Sin foto, lo que escribió va primero. */}
      {text && !media ? (
        <Text numberOfLines={full ? undefined : 5} style={styles.text}>
          {text}
        </Text>
      ) : null}
      {children ? <View style={styles.inside}>{children}</View> : null}

      <View style={styles.footer}>
        <SparkAction lit={liked} count={likesCount} onPress={() => onLike(!liked)} />
        <PostAction
          icon={MessageCircle}
          label="Comentarios"
          count={commentsCount}
          onPress={onComments}
        />
        {onShare ? (
          <View style={styles.share}>
            <PostAction icon={Share} label="Compartir" onPress={onShare} />
          </View>
        ) : null}
      </View>

      {text && media ? (
        <Text numberOfLines={full ? undefined : 3} style={styles.text}>
          {text}
        </Text>
      ) : null}
      {!media && bursts > 0 ? <SparkBurst key={bursts} /> : null}
    </Pressable>
  );
}

type PostActionProps = {
  icon: LucideIcon;
  label: string;
  count?: number;
  onPress: () => void;
};

/** Un botón del pie de la publicación: ícono y, si se cuentan, cuántos van. */
function PostAction({ icon: Icon, label, count, onPress }: PostActionProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}, ${formatNumber(count)}`}
      onPress={onPress}
      style={styles.action}
    >
      <Icon color={colors.text} size={iconSize.tab} />
      {count === undefined ? null : <Text variant="value">{formatNumber(count)}</Text>}
    </Touch>
  );
}

/** Lo mismo que `PostCard` mientras llegan los datos. */
export function PostSkeleton() {
  const styles = useStyles();
  const { height } = useMediaSize();
  return (
    <View style={styles.post}>
      <View style={styles.top}>
        <Skeleton width={42} height={42} round />
        <View style={[styles.flex, styles.skeletonLines]}>
          <Skeleton width="45%" />
          <Skeleton width="65%" height={12} />
        </View>
      </View>
      <Skeleton height={height} square />
    </View>
  );
}

// ─── Comentarios ────────────────────────────────────────────────────────────────

type CommentRowProps = {
  author: Person;
  /** Vacío si es solo una foto. */
  text: string;
  photo?: string | null;
  /** "Hace 5 min" o "Enviando…". */
  when: string;
  /** Todavía no llegó a la API: va apagado. */
  sending?: boolean;
  onAuthor: () => void;
  /** Solo si lo puedo borrar: es mío o está en una publicación mía. */
  onDelete?: () => void;
};

/** Un comentario: quién, cuándo y qué dijo. */
export function CommentRow({
  author,
  text,
  photo,
  when,
  sending = false,
  onAuthor,
  onDelete,
}: CommentRowProps) {
  const styles = useStyles();
  return (
    <View style={[styles.comment, sending && styles.sending]}>
      <Avatar
        name={author.name}
        uri={author.uri}
        size={36}
        accessibilityLabel={`Ver el perfil de ${author.name}`}
        onPress={onAuthor}
      />
      <View style={styles.flex}>
        <View style={styles.commentTitle}>
          <Text variant="cardTitle" numberOfLines={1} style={styles.shrink}>
            {author.name}
          </Text>
          <Text variant="caption" tone="secondary">
            {when}
          </Text>
          {onDelete ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Borrar el comentario de ${author.name}`}
              hitSlop={14}
              onPress={onDelete}
              style={({ pressed }) => [styles.delete, pressed && styles.pressed]}
            >
              <Text variant="caption" tone="secondary">
                Borrar
              </Text>
            </Pressable>
          ) : null}
        </View>
        {text ? <Text>{text}</Text> : null}
        {photo ? <Photo uri={photo} label={`Foto de ${author.name}`} small zoom /> : null}
      </View>
    </View>
  );
}

type CommentInputProps = {
  ref?: Ref<TextInputInstance>;
  value: string;
  onChangeText: (text: string) => void;
  maxLength: number;
  /** La foto elegida, antes de enviar. */
  photo?: string | null;
  onPickPhoto: () => void;
  onRemovePhoto: () => void;
  onSend: () => void;
};

/** El campo para comentar: texto, una foto o las dos cosas. Crece hasta 5 líneas. */
export function CommentInput({
  ref,
  value,
  onChangeText,
  maxLength,
  photo,
  onPickPhoto,
  onRemovePhoto,
  onSend,
}: CommentInputProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const empty = value.trim() === '' && !photo;
  return (
    <View style={styles.composerBox}>
      {photo ? (
        <View style={styles.attached}>
          <Image
            source={{ uri: photo }}
            accessible
            accessibilityLabel="La foto que elegiste"
            accessibilityIgnoresInvertColors
            style={styles.attachedImage}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar la foto"
            hitSlop={12}
            onPress={onRemovePhoto}
            style={({ pressed }) => [styles.detach, pressed && styles.pressed]}
          >
            <X color={colors.text} size={iconSize.pill} />
          </Pressable>
        </View>
      ) : null}
      <View style={styles.composer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={photo ? 'Cambiar la foto' : 'Sumar una foto'}
          hitSlop={4}
          onPress={onPickPhoto}
          style={({ pressed }) => [styles.pick, pressed && styles.pressed]}
        >
          <ImagePlus color={colors.textSecondary} size={iconSize.button} />
        </Pressable>
        <TextInput
          ref={ref}
          accessibilityLabel="Escribe un comentario"
          placeholder="Escribe un comentario…"
          placeholderTextColor={colors.textSecondary}
          selectionColor={colors.fire}
          multiline
          maxLength={maxLength}
          value={value}
          onChangeText={onChangeText}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enviar comentario"
          accessibilityState={{ disabled: empty }}
          disabled={empty}
          hitSlop={4}
          onPress={onSend}
          style={({ pressed }) => [
            styles.send,
            empty && styles.sendEmpty,
            pressed && styles.pressed,
          ]}
        >
          <ArrowUp color={empty ? colors.textSecondary : colors.onInk} size={iconSize.button} />
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
  post: {
    gap: space.md,
    paddingVertical: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.surface,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xl },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  menu: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -space.md,
  },
  inside: { paddingHorizontal: space.xl },
  text: { paddingHorizontal: space.xl, marginTop: -space.sm },
  skeletonLines: { gap: space.xs + 2 },
  author: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  footer: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.xl,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.touch,
    minWidth: size.touch,
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
  },
  share: { marginLeft: 'auto' },
  comment: { flexDirection: 'row', gap: space.md },
  commentTitle: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sending: { opacity: 0.6 },
  delete: { marginLeft: 'auto' },
  composerBox: { gap: space.sm },
  attached: { alignSelf: 'flex-start' },
  attachedImage: { width: 72, height: 90, borderRadius: radius.control },
  detach: {
    position: 'absolute',
    top: -space.sm,
    right: -space.sm,
    padding: space.xs + 1,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.control,
  },
  pick: {
    width: size.touch - space.sm,
    height: size.touch,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  input: {
    ...type.body,
    flex: 1,
    minHeight: size.touch,
    // 5 líneas, con el margen y el borde de arriba y abajo.
    maxHeight: type.body.lineHeight * 5 + 20,
    paddingVertical: 9,
    paddingHorizontal: space.lg,
    borderRadius: size.touch / 2,
    // El cursor ya marca el foco: sin esto, en web se suma el borde del navegador.
    outlineWidth: 0,
    backgroundColor: colors.control,
    color: colors.text,
    textAlignVertical: 'center',
  },
  send: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
  sendEmpty: { backgroundColor: colors.control },
}));
