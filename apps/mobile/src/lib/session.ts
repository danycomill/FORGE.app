import { create } from 'zustand';

type SessionState = {
  isSignedIn: boolean;
  signIn: () => void;
  signOut: () => void;
};

/**
 * Sesión provisoria para el guard de rutas: vive solo en memoria y arranca sin sesión.
 * T-07 la reemplaza por la sesión real (tokens en expo-secure-store y refresh contra la API).
 */
export const useSession = create<SessionState>()((set) => ({
  isSignedIn: false,
  signIn: () => set({ isSignedIn: true }),
  signOut: () => set({ isSignedIn: false }),
}));
