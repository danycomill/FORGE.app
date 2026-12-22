import { useLocalSearchParams } from 'expo-router';

import { PeopleScreen } from '@/features/profile/people-screen';

/** Quiénes siguen a una persona. */
export default function SeguidoresScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PeopleScreen userId={id} list="followers" />;
}
