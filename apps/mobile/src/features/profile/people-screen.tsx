import { Users } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useSession } from '@/lib/session';
import { usePeople, useUserProfile, type FollowList } from '@/lib/users';
import { BackLink } from '@/ui/back-link';
import { EmptyState, Toast } from '@/ui/feedback';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { makeStyles } from '@/ui/theme-provider';

import { PeopleList } from './people-list';

const copy: Record<FollowList, { title: string; mine: [string, string]; theirs: string }> = {
  followers: {
    title: 'Seguidores',
    mine: ['Todavía no te sigue nadie', 'Cuando alguien te siga, aparece aquí.'],
    theirs: 'Todavía no tiene seguidores',
  },
  following: {
    title: 'Siguiendo',
    mine: ['Todavía no sigues a nadie', 'Las personas que sigas aparecen aquí.'],
    theirs: 'Todavía no sigue a nadie',
  },
};

/** Seguidores o seguidos de una persona (T-16). */
export function PeopleScreen({ userId, list }: { userId: string; list: FollowList }) {
  const styles = useStyles();
  const myId = useSession((s) => s.user?.id);
  const owner = useUserProfile(userId).data;
  const people = usePeople(userId, list);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  const { title, mine, theirs } = copy[list];
  const [emptyTitle, emptyMessage] = userId === myId ? mine : [theirs];

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} style={styles.screen}>
        <BackLink />
        <ScreenHeader title={title} subtitle={owner?.displayName} />
        <PeopleList
          list={people}
          empty={<EmptyState icon={Users} title={emptyTitle} message={emptyMessage} />}
          onError={setNotice}
        />
      </Screen>
      <Toast visible={notice !== null} message={notice ?? ''} tone="error" onHide={hideNotice} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  // La lista llega hasta el borde de abajo.
  screen: { paddingBottom: 0 },
}));
