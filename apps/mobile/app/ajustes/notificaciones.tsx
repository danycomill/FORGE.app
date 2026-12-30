import type { NotificationType } from '@forge/shared';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { Reminders } from '@/features/notifications/reminders';
import { PushPrompt } from '@/features/notifications/push-prompt';
import { useNotificationSettings, useUpdateNotificationSettings } from '@/lib/notifications';
import { errorMessage } from '@/lib/query';
import { BackLink } from '@/ui/back-link';
import type { EmblemName } from '@/ui/emblem';
import { EmptyState, Skeleton, Toast } from '@/ui/feedback';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SettingsGroup, SettingsRow } from '@/ui/settings-group';
import { makeStyles } from '@/ui/theme-provider';
import { Toggle } from '@/ui/toggle';

/** Los avisos de duelos se suman cuando estén los duelos (T-22). */
const TYPES: { type: NotificationType; object: EmblemName; title: string; detail: string }[] = [
  {
    type: 'streak_at_risk',
    object: 'flame',
    title: 'Racha en riesgo',
    detail: 'Si hoy te toca entrenar para no perderla',
  },
  {
    type: 'new_follower',
    object: 'friend',
    title: 'Nuevos seguidores',
    detail: 'Cuando alguien empieza a seguirte',
  },
  {
    type: 'likes',
    object: 'spark',
    title: 'Chispas',
    detail: 'Cuando le dan chispas a una publicación tuya',
  },
  {
    type: 'comments',
    object: 'comment',
    title: 'Comentarios',
    detail: 'Cuando comentan una publicación tuya',
  },
];

/** Qué avisos llegan al teléfono (T-25). Lo apagado igual aparece en la campana. */
export default function AjustesNotificacionesScreen() {
  const styles = useStyles();
  const settings = useNotificationSettings();
  const update = useUpdateNotificationSettings();
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader title="Notificaciones" />
        <PushPrompt />
        {settings.data ? (
          <SettingsGroup
            title="De otras personas y tu racha"
            footer="Lo que apagues deja de sonar en tu teléfono, pero lo sigues viendo en la campana."
          >
            {TYPES.map(({ type, object, title, detail }) => (
              <SettingsRow
                key={type}
                object={object}
                title={title}
                detail={detail}
                right={
                  <Toggle
                    accessibilityLabel={title}
                    value={settings.data[type]}
                    onValueChange={(on) =>
                      update.mutate(
                        { [type]: on },
                        { onError: (error) => setNotice(errorMessage(error)) },
                      )
                    }
                  />
                }
              />
            ))}
          </SettingsGroup>
        ) : settings.error ? (
          <EmptyState
            broken
            title="No pudimos cargar tus avisos"
            message={errorMessage(settings.error)}
            action={{ label: 'Reintentar', onPress: () => void settings.refetch() }}
          />
        ) : (
          <Skeleton height={280} />
        )}
        <Reminders onDenied={setNotice} />
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
}));
