import { create } from 'zustand';

/** Las publicaciones que se ven ahora en el feed: solo esas mueven su figura. */
export const useOnScreen = create<{ ids: readonly string[] }>(() => ({ ids: [] }));
