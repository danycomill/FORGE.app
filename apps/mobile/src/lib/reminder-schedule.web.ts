/** La vista web de desarrollo no programa avisos: solo se ven los ajustes. */
export const scheduleReminders: (planned: readonly unknown[]) => Promise<void> = () =>
  Promise.resolve();

export const useReminderTaps: (ready: boolean) => void = () => undefined;
