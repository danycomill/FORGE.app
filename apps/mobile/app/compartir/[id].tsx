import { router, useLocalSearchParams } from 'expo-router';
import { Check, Download, Link, Share, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, useWindowDimensions, View, type ViewInstance } from 'react-native';

import { ask } from '@/lib/dialog';
import { ApiRequestError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { copyPostLink, saveCard, shareCard, shareContent, useWorkoutShare } from '@/lib/share';
import { goBack } from '@/ui/back-link';
import { IconButton, RoundButton } from '@/ui/buttons';
import { EmptyState, Retry, Skeleton, Toast } from '@/ui/feedback';
import { Chip } from '@/ui/pill';
import { Screen } from '@/ui/screen';
import { ShareCard, shareTemplates, storySize, type ShareTemplate } from '@/ui/share-card';
import { Text } from '@/ui/text';
import { size, space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';

/** Parte del ancho de la pantalla que ocupa la tarjeta. */
const CARD_WIDTH = 0.74;

/** Cuánto dura "Copiado" en el botón. */
const COPIED_MS = 2000;

type Destination = 'share' | 'link' | 'save';
type Notice = { message: string; tone: 'success' | 'error' };

const failures: Record<Destination, string> = {
  share: 'No pudimos compartir la imagen. Prueba de nuevo.',
  link: 'No pudimos copiar el link. Prueba de nuevo.',
  save: 'No pudimos guardar la imagen. Prueba de nuevo.',
};

/** Compartir un entreno como historia (T-26, pantalla 09). El `id` es el del entreno. */
export default function CompartirScreen() {
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const share = useWorkoutShare(id);
  const username = useSession((s) => s.user?.username ?? '');
  const window = useWindowDimensions();
  const [room, setRoom] = useState(0);
  const [template, setTemplate] = useState<ShareTemplate>('heat');
  const [working, setWorking] = useState<Destination | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [copied, setCopied] = useState(false);
  const card = useRef<ViewInstance>(null);
  const hideNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const content = useMemo(
    () => (share.data ? shareContent(share.data, username) : null),
    [share.data, username],
  );
  const postId = share.data?.postId;
  // Ese ancho, salvo que el teléfono sea bajo o la letra, grande: ahí se achica para entrar.
  const width = Math.min(window.width * CARD_WIDTH, (room * storySize.width) / storySize.height);
  const height = (width * storySize.height) / storySize.width;

  const run = async (destination: Destination, action: () => Promise<Notice | null>) => {
    if (working) return;
    setWorking(destination);
    try {
      setNotice(await action());
    } catch {
      setNotice({ message: failures[destination], tone: 'error' });
    } finally {
      setWorking(null);
    }
  };

  const onShare = () =>
    void run('share', async () => {
      await shareCard(card);
      return null;
    });

  const onSave = () =>
    void run('save', async () => {
      if (await saveCard(card)) return { message: 'Guardada en tus fotos', tone: 'success' };
      ask(
        'FORGE no puede guardar en tus fotos',
        'Actívalo en los ajustes del teléfono para guardar la imagen.',
        [
          { text: 'Ahora no', style: 'cancel' },
          { text: 'Abrir ajustes', onPress: () => void Linking.openSettings() },
        ],
      );
      return null;
    });

  const onCopyLink = (post: string) =>
    void run('link', async () => {
      await copyPostLink(post);
      // Se avisa en el botón: desde Android 13 el sistema muestra además su propio cartel.
      setCopied(true);
      return null;
    });

  const destination = (value: Destination) => ({
    busy: working === value,
    disabled: !content || working !== null,
  });

  if (share.error instanceof ApiRequestError && share.error.status === 404) {
    return (
      <Screen withTabBar={false} style={styles.missing}>
        <EmptyState
          object="broken"
          title="Este entreno no se puede compartir"
          message="Ya no está, o no es tuyo."
          action={{ label: 'Volver a Forja', onPress: () => router.dismissTo('/') }}
        />
      </Screen>
    );
  }

  return (
    <>
      <Screen withTabBar={false} style={styles.screen}>
        <View style={styles.header}>
          <IconButton icon={X} accessibilityLabel="Cerrar" onPress={goBack} />
          <Text variant="cardTitle" accessibilityRole="header" style={styles.title}>
            Comparte tu sesión
          </Text>
          <IconButton
            icon={Download}
            accessibilityLabel="Guardar en tus fotos"
            disabled={!content || working !== null}
            onPress={onSave}
          />
        </View>

        <View style={styles.room} onLayout={(event) => setRoom(event.nativeEvent.layout.height)}>
          {room === 0 ? null : content ? (
            <ShareCard ref={card} template={template} content={content} width={width} />
          ) : share.error ? (
            <Retry
              message="No pudimos preparar tu tarjeta."
              loading={share.isFetching}
              onPress={() => void share.refetch()}
            />
          ) : (
            <Skeleton width={width} height={height} />
          )}
        </View>

        <View style={styles.templates}>
          {shareTemplates.map(({ value, label }) => (
            <Chip
              key={value}
              label={label}
              selected={value === template}
              onPress={() => setTemplate(value)}
            />
          ))}
        </View>

        <View style={styles.destinations}>
          <RoundButton
            primary
            icon={Share}
            label="Compartir"
            onPress={onShare}
            {...destination('share')}
          />
          {postId ? (
            <RoundButton
              icon={copied ? Check : Link}
              label={copied ? 'Copiado' : 'Copiar link'}
              onPress={() => onCopyLink(postId)}
              {...destination('link')}
            />
          ) : null}
          <RoundButton icon={Download} label="Guardar" onPress={onSave} {...destination('save')} />
        </View>
      </Screen>
      <Toast
        visible={notice !== null}
        message={notice?.message ?? ''}
        tone={notice?.tone}
        onHide={hideNotice}
      />
    </>
  );
}

const useStyles = makeStyles(() => ({
  screen: { gap: space.xl },
  missing: { justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginHorizontal: -space.md,
  },
  title: { flex: 1, textAlign: 'center' },
  room: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  templates: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.sm,
  },
  destinations: {
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: size.cta + space.xxl,
    gap: space.lg,
  },
}));
