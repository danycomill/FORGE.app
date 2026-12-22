import { useLocalSearchParams } from 'expo-router';

import { PeopleScreen } from '@/features/profile/people-screen';

/** A quiénes sigue una persona. */
export default function SiguiendoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PeopleScreen userId={id} list="following" />;
}
