import { formatNumber, type Exercise } from '@forge/shared';
import {
  ArrowUp,
  ImagePlus,
  MessageCircle,
  Share,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { Fragment, useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { Image, Pressable, TextInput, View, type TextInputInstance } from 'react-native';

import { Avatar } from './avatar';
import { ExerciseArt } from './exercise-art';
import { Skeleton } from './feedback';
import { Forged } from './forged';
import { Photo } from './photo';
import { Plate } from './plate';
import { SparkAction, SparkBurst } from './spark';
import { Text } from './text';
import { iconSize, radius, size, space, type } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

/** Publicaciones y comentarios (docs/16-design-system.md §6): quién va sobre el fondo, y lo que hizo en una placa. */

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

/** Una publicación: quién, cuándo y dónde, su contenido, las chispas y los comentarios. */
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
    <Pressable
      accessible={false}
      onPress={onPress}
      style={({ pressed }) => [styles.post, pressed && onOpen && styles.postPressed]}
    >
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
        <Avatar name={author.name} uri={author.uri} />
        <View style={styles.flex}>
          <Text variant="cardTitle" numberOfLines={1}>
            {author.name}
          </Text>
          <View style={styles.detail}>
            <Text variant="bodySm" tone="secondary" numberOfLines={1} style={styles.shrink}>
              {detail}
            </Text>
            {verified ? <ShieldCheck color={colors.live} size={iconSize.pill} /> : null}
          </View>
        </View>
      </Touch>

      {children}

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

      {bursts > 0 ? <SparkBurst key={bursts} /> : null}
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
      <Icon color={colors.textSecondary} size={iconSize.button} />
      {count ? (
        <Text variant="label" tone="secondary">
          {formatNumber(count)}
        </Text>
      ) : null}
    </Touch>
  );
}

/** Lo mismo que `PostCard` mientras llegan los datos. */
export function PostSkeleton() {
  const styles = useStyles();
  return (
    <View style={styles.post}>
      <View style={styles.author}>
        <Skeleton width={size.avatar} height={size.avatar} round />
        <View style={[styles.flex, styles.skeletonLines]}>
          <Skeleton width="45%" />
          <Skeleton width="65%" height={12} />
        </View>
      </View>
      <Skeleton width="55%" height={20} />
      <Skeleton height={50} />
      <Skeleton width="30%" height={20} />
    </View>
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
            <Text variant="stat" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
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

/** El ejercicio, para dibujarlo. Sin el catálogo cargado va solo el nombre. */
type Drawn = Pick<Exercise, 'slug' | 'equipment'>;

type PostRecordsProps = {
  records: readonly { name: string; value: string; exercise?: Drawn }[];
  /** Los que no entraron en la card. */
  more?: number;
};

/** Los récords de un entreno: ejercicio y marca. */
export function PostRecords({ records, more = 0 }: PostRecordsProps) {
  const styles = useStyles();
  return (
    <View style={styles.records}>
      <Text variant="label" tone="secondary">
        {records.length + more === 1 ? 'Récord' : 'Récords'}
      </Text>
      {records.map(({ name, value, exercise }) => (
        <View key={name} accessible style={styles.record}>
          {exercise ? <ExerciseArt exercise={exercise} size={RECORD_ART} /> : null}
          <Text variant="cardTitle" numberOfLines={2} style={styles.flex}>
            {name}
          </Text>
          <Text variant="stat" tone="fire">
            {value}
          </Text>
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
  drawing?: Drawn;
};

const RECORD_ART = 56;
const RECORD_HERO = 196;

/** Un récord que se publica solo: la marca, encendida, y cómo se hizo. */
export function PostRecord({ exercise, label, value, drawing }: PostRecordProps) {
  const styles = useStyles();
  return (
    <Plate hot>
      <View style={styles.recordHero}>
        <View accessible style={styles.flex}>
          <Text variant="bodySm" tone="secondary">
            {label}
          </Text>
          <Text
            variant="timer"
            tone="fire"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.4}
          >
            {value}
          </Text>
          <Text variant="cardTitle">{exercise}</Text>
        </View>
        {drawing ? (
          <View style={styles.recordArt}>
            <ExerciseArt exercise={drawing} size={RECORD_HERO} moving bare />
          </View>
        ) : (
          <Forged name="medal" size={RECORD_HERO / 2} />
        )}
      </View>
    </Plate>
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
          <ArrowUp color={empty ? colors.textSecondary : colors.onCream} size={iconSize.button} />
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
    paddingTop: space.xl,
  },
  postPressed: { opacity: 0.85 },
  skeletonLines: { gap: space.xs + 2 },
  author: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  detail: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  footer: { flexDirection: 'row', gap: space.xl, marginTop: -space.xs },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.touch,
    minWidth: size.touch,
    gap: space.xs + 2,
  },
  share: { marginLeft: 'auto', marginRight: -space.md },
  stats: { flexDirection: 'row' },
  // Si no entran, cede primero la separación y después las cifras.
  statGap: { width: space.xxl + space.xs, minWidth: space.md, flexShrink: 100 },
  records: { gap: space.md },
  recordHero: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  recordArt: { marginVertical: -space.lg, marginRight: -space.xl },
  record: { flexDirection: 'row', alignItems: 'center', gap: space.md },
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
    backgroundColor: colors.cream,
  },
  sendEmpty: { backgroundColor: colors.control },
}));
