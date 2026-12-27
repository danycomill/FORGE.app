import { formatNumber } from '@forge/shared';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowUp,
  Hand,
  ImagePlus,
  MessageCircle,
  Share,
  ShieldCheck,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { Fragment, useEffect, useRef, type ReactNode, type Ref } from 'react';
import { Image, Pressable, TextInput, View, type TextInputInstance } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Avatar } from './avatar';
import { Card } from './card';
import { Skeleton } from './feedback';
import { IconTile } from './icon-tile';
import { Photo } from './photo';
import { Text } from './text';
import { iconSize, radius, size, space, type } from './theme';
import { makeStyles, useTheme } from './theme-provider';

/**
 * Publicaciones y comentarios (docs/16-design-system.md §6): la card sale de "04 · Comunidad", de la
 * página clara del Figma, con los colores de cada tema.
 */

type Person = { name: string; uri?: string | null };

// ─── PostCard ───────────────────────────────────────────────────────────────────

/** Dos toques en menos de este tiempo son un "me gusta"; uno solo abre la publicación. */
const DOUBLE_TAP_MS = 250;

type PostCardProps = {
  author: Person;
  /** "Entreno · hace 2 h · Iron Club Palermo". */
  detail: string;
  /** Con check-in en el gym. */
  verified?: boolean;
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
  children: ReactNode;
};

/** Una publicación: quién, cuándo y dónde, su contenido y los "me gusta" y comentarios. */
export function PostCard({
  author,
  detail,
  verified = false,
  liked,
  likesCount,
  commentsCount,
  onAuthor,
  onLike,
  onOpen,
  onComments,
  onShare,
  children,
}: PostCardProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const lastTap = useRef(0);
  const opening = useRef<ReturnType<typeof setTimeout>>(undefined);
  const burst = useSharedValue(0);
  const burstStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, burst.value),
    transform: [{ scale: 0.6 + burst.value * 0.4 }, { rotate: '-12deg' }],
  }));

  useEffect(() => () => clearTimeout(opening.current), []);

  const onPress = () => {
    const now = Date.now();
    const isDouble = now - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = now;
    clearTimeout(opening.current);
    if (isDouble) {
      // El doble toque solo suma: para sacarlo está el botón.
      if (!liked) onLike(true);
      burst.value = withSequence(
        withSpring(1, { duration: 350, dampingRatio: 0.55 }),
        withDelay(150, withTiming(0, { duration: 200 })),
      );
    } else if (onOpen) {
      opening.current = setTimeout(onOpen, DOUBLE_TAP_MS);
    }
  };

  // La card no es "accessible": con un lector de pantalla se llega a cada parte, y se abre desde los
  // comentarios.
  return (
    <Pressable
      accessible={false}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && onOpen && styles.cardPressed]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[author.name, detail, verified ? 'verificado' : null]
          .filter(Boolean)
          .join(', ')}
        accessibilityHint="Abre su perfil"
        onPress={onAuthor}
        style={({ pressed }) => [styles.author, pressed && styles.pressed]}
      >
        <Avatar name={author.name} uri={author.uri} size={40} />
        <View style={styles.flex}>
          <Text variant="sectionTitle" numberOfLines={1}>
            {author.name}
          </Text>
          <View style={styles.detail}>
            <Text variant="bodySm" tone="secondary" numberOfLines={1} style={styles.shrink}>
              {detail}
            </Text>
            {verified ? <ShieldCheck color={colors.live} size={iconSize.pill} /> : null}
          </View>
        </View>
      </Pressable>

      {children}

      <View style={styles.footer}>
        <PostAction
          icon={Hand}
          label="Me gusta"
          count={likesCount}
          on={liked}
          onPress={() => onLike(!liked)}
        />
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

      <View pointerEvents="none" style={styles.burst}>
        <Animated.View style={burstStyle}>
          <Hand color={colors.fire} fill={colors.hotSurfaceStrong} size={96} strokeWidth={7} />
        </Animated.View>
      </View>
    </Pressable>
  );
}

type PostActionProps = {
  icon: LucideIcon;
  label: string;
  count?: number;
  /** Encendido: ya le di "me gusta". */
  on?: boolean;
  onPress: () => void;
};

/** Un botón del pie de la publicación: ícono y, si se cuentan, cuántos van. */
function PostAction({ icon: Icon, label, count, on = false, onPress }: PostActionProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}, ${formatNumber(count)}`}
      accessibilityState={{ selected: on }}
      hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Icon color={on ? colors.fire : colors.textSecondary} size={iconSize.button} />
      {count ? (
        <Text variant={on ? 'sectionTitle' : 'body'} tone={on ? 'primary' : 'secondary'}>
          {formatNumber(count)}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Lo mismo que `PostCard` mientras llegan los datos. */
export function PostSkeleton() {
  const styles = useStyles();
  return (
    <Card>
      <View style={styles.author}>
        <Skeleton width={40} height={40} round />
        <View style={[styles.flex, styles.skeletonLines]}>
          <Skeleton width="45%" />
          <Skeleton width="65%" height={12} />
        </View>
      </View>
      <Skeleton width="55%" height={20} />
      <Skeleton height={38} />
      <Skeleton width="30%" height={20} />
    </Card>
  );
}

// ─── Contenido de la publicación ────────────────────────────────────────────────

/** Los números de un entreno en una línea: volumen, tiempo y series. */
export function PostStats({ stats }: { stats: readonly { value: string; label: string }[] }) {
  const styles = useStyles();
  return (
    <View style={styles.stats}>
      {stats.map(({ value, label }, index) => (
        <Fragment key={label}>
          {index > 0 ? <View style={styles.statGap} /> : null}
          {/* El número se puede achicar; si lo más ancho es la palabra, se cortaría. */}
          <View accessible style={value.length > label.length && styles.shrink}>
            <Text variant="counter" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {value}
            </Text>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {label}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

type PostRecordsProps = {
  records: readonly { name: string; value: string }[];
  /** Los que no entraron en la card. */
  more?: number;
};

/** Los récords de un entreno, sobre ámbar tostado: ejercicio y marca. */
export function PostRecords({ records, more = 0 }: PostRecordsProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.records}>
      <View style={styles.recordsTitle}>
        <Trophy color={colors.onAmber} size={iconSize.pill} />
        <Text variant="label" tone="onAmber">
          {records.length + more === 1 ? 'Récord' : 'Récords'}
        </Text>
      </View>
      {records.map(({ name, value }) => (
        <View key={name} accessible style={styles.record}>
          <Text variant="body" numberOfLines={2} style={styles.flex}>
            {name}
          </Text>
          <Text variant="value">{value}</Text>
        </View>
      ))}
      {more > 0 ? (
        <Text variant="caption" tone="secondary">
          y {more} más
        </Text>
      ) : null}
    </View>
  );
}

type PostRecordProps = {
  exercise: string;
  /** "Peso máximo". */
  label: string;
  /** "102,5 kg". */
  value: string;
};

/** Un récord que se publica solo: la marca, encendida. */
export function PostRecord({ exercise, label, value }: PostRecordProps) {
  const { gradients } = useTheme();
  const styles = useStyles();
  return (
    <LinearGradient colors={gradients.hotTile} style={styles.bigRecord}>
      <IconTile icon={Trophy} hot />
      <View accessible style={styles.flex}>
        <Text variant="record" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {value}
        </Text>
        <Text variant="rowTitle">{exercise}</Text>
        <Text variant="caption" tone="secondary">
          {label}
        </Text>
      </View>
    </LinearGradient>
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
          <Text variant="rowTitle" numberOfLines={1} style={styles.shrink}>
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
          <ImagePlus color={colors.textSecondary} size={iconSize.tile} />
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
          <ArrowUp color={empty ? colors.textSecondary : colors.onAccent} size={iconSize.button} />
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardPressed: { opacity: 0.9 },
  skeletonLines: { gap: space.xs + 2 },
  author: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  detail: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  footer: { flexDirection: 'row', gap: space.xl },
  action: { flexDirection: 'row', alignItems: 'center', minHeight: 21, gap: space.xs + 2 },
  share: { marginLeft: 'auto' },
  burst: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: { flexDirection: 'row' },
  // Si no entran, cede primero la separación y después las cifras.
  statGap: { width: space.xxl + space.xs, minWidth: space.md, flexShrink: 100 },
  records: {
    gap: space.xs + 2,
    padding: space.md,
    borderRadius: radius.tile,
    backgroundColor: colors.amberSurface,
  },
  recordsTitle: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  record: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  bigRecord: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.record,
    borderWidth: 1,
    borderColor: colors.hotBorder,
  },
  comment: { flexDirection: 'row', gap: space.sm + 2 },
  commentTitle: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sending: { opacity: 0.6 },
  delete: { marginLeft: 'auto' },
  composerBox: { gap: space.sm },
  attached: { alignSelf: 'flex-start' },
  attachedImage: { width: 72, height: 90, borderRadius: radius.input },
  detach: {
    position: 'absolute',
    top: -space.sm,
    right: -space.sm,
    padding: space.xs + 1,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  pick: { height: size.iconButton, justifyContent: 'center' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  input: {
    ...type.body,
    flex: 1,
    minHeight: size.iconButton,
    // 5 líneas, con el margen y el borde de arriba y abajo.
    maxHeight: type.body.lineHeight * 5 + 20,
    paddingVertical: 9,
    paddingHorizontal: space.lg,
    borderRadius: size.iconButton / 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.text,
    textAlignVertical: 'center',
  },
  send: {
    width: size.iconButton,
    height: size.iconButton,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.fire,
  },
  sendEmpty: { backgroundColor: colors.surfaceRaised },
}));
