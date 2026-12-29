import type { NotificationType } from '@forge/shared';
import { WifiOff } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Switch, View } from 'react-native';

import { PushPrompt } from '@/features/notifications/push-prompt';
import { useNotificationSettings, useUpdateNotificationSettings } from '@/lib/notifications';
import { errorMessage } from '@/lib/query';
import { BackLink } from '@/ui/back-link';
import { EmptyState, Skeleton, Toast } from '@/ui/feedback';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

/** Los avisos de duelos se suman cuando estén los duelos (T-22). */
const TYPES: { type: NotificationType; title: string; detail: string }[] = [
  {
    type: 'streak_at_risk',
    title: 'Racha en riesgo',
    detail: 'Si hoy te toca entrenar para no perderla',
  },
  { type: 'new_follower', title: 'Nuevos seguidores', detail: 'Cuando alguien empieza a seguirte' },
  { type: 'likes', title: 'Chispas', detail: 'Cuando le dan chispas a una publicación tuya' },
  { type: 'comments', title: 'Comentarios', detail: 'Cuando comentan una publicación tuya' },
];

/** Qué avisos llegan al teléfono (T-25). Lo apagado igual aparece en la campana. */
export default function AjustesNotificacionesScreen() {
  const { colors } = useTheme();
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
          <View style={styles.card}>
            {TYPES.map(({ type, title, detail }, index) => (
              <View key={type} style={[styles.row, index > 0 && styles.divider]}>
                <View style={styles.flex}>
                  <Text variant="cardTitle">{title}</Text>
                  <Text variant="bodySm" tone="secondary">
                    {detail}
                  </Text>
                </View>
                <Switch
                  accessibilityLabel={title}
                  value={settings.data[type]}
                  onValueChange={(on) =>
                    update.mutate(
                      { [type]: on },
                      { onError: (error) => setNotice(errorMessage(error)) },
                    )
                  }
                  trackColor={{ false: colors.track, true: colors.fire }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={colors.track}
                />
              </View>
            ))}
          </View>
        ) : settings.error ? (
          <EmptyState
            icon={WifiOff}
            title="No pudimos cargar tus avisos"
            message={errorMessage(settings.error)}
            action={{ label: 'Reintentar', onPress: () => void settings.refetch() }}
          />
        ) : (
          <Skeleton height={280} />
        )}
        <Text variant="bodySm" tone="secondary">
          Lo que apagues deja de sonar en tu teléfono, pero lo sigues viendo en la campana.
        </Text>
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  card: {
    paddingHorizontal: space.lg,
    borderRadius: radius.item,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
}));
