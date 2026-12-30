import { defaultReminders, plannedReminders, type ReminderSettings } from '@forge/shared';
import { useEffect } from 'react';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';

import { useFood } from './food';
import { scheduleReminders, useReminderTaps } from './reminder-schedule';
import { useSession } from './session';

/** Los recordatorios de este teléfono (T-25), separados por cuenta. */

const storage = createMMKV({ id: 'forge-reminders' });

function read(userId: string | undefined): ReminderSettings {
  const saved = userId ? storage.getString(userId) : undefined;
  // Lo que se agregue después empieza apagado también para quien ya guardó los suyos.
  return { ...defaultReminders, ...(saved ? (JSON.parse(saved) as ReminderSettings) : null) };
}

const useStore = create<{ userId?: string; settings: ReminderSettings }>()(() => ({
  settings: defaultReminders,
}));

export const useReminders = (): ReminderSettings => useStore((s) => s.settings);

export function setReminder<K extends keyof ReminderSettings>(
  kind: K,
  change: Partial<ReminderSettings[K]>,
): void {
  const { userId, settings } = useStore.getState();
  if (!userId) return;
  const next = { ...settings, [kind]: { ...settings[kind], ...change } };
  storage.set(userId, JSON.stringify(next));
  useStore.setState({ settings: next });
}

/** Mantiene lo programado al día. Al cerrar sesión se cancela todo. */
export function useReminderSync(ready: boolean): void {
  const userId = useSession((s) => s.user?.id);
  const signedOut = useSession((s) => s.status === 'signedOut');
  const settings = useReminders();
  const owner = useStore((s) => s.userId);
  const fast = useFood((s) => s.fast);

  useEffect(() => {
    if (userId) useStore.setState({ userId, settings: read(userId) });
  }, [userId]);

  useEffect(() => {
    // Hasta leer los de esta cuenta no se toca nada.
    if (!signedOut && (!ready || !userId || owner !== userId)) return;
    const planned = signedOut ? [] : plannedReminders(settings, fast, Date.now());
    scheduleReminders(planned).catch((error: unknown) => {
      console.warn('No se pudieron programar los recordatorios', error);
    });
  }, [ready, signedOut, userId, owner, settings, fast]);

  useReminderTaps(ready);
}
