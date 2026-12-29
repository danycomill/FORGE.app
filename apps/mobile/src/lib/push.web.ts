/** La vista web de desarrollo no recibe avisos push: solo se ve la lista de la campana. */
export const usePushNotifications: (ready: boolean) => void = () => undefined;

export const canPush = (): Promise<boolean> => Promise.resolve(true);

export const enablePush = (): Promise<boolean> => Promise.resolve(true);
