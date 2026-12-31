import { createMMKV, useMMKVString } from 'react-native-mmkv';
import { useSession } from './session';

export type AthleteSex = 'male' | 'female';
const storage = createMMKV({ id: 'forge-athlete' });
const key = (id: string) => 'sex:' + id;
export function saveAthleteSex(id: string, sex: AthleteSex) {
  storage.set(key(id), sex);
}
export function useAthleteSex() {
  const id = useSession((s) => s.user?.id);
  const [value] = useMMKVString(key(id ?? ''), storage);
  return value === 'female' || value === 'male' ? value : undefined;
}
