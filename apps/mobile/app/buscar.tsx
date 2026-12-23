import { Search, UserSearch } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { PeopleList } from '@/features/profile/people-list';
import { useDebounced } from '@/lib/clock';
import { useSearchPeople, useSuggestions } from '@/lib/users';
import { BackLink } from '@/ui/back-link';
import { EmptyState, Toast } from '@/ui/feedback';
import { SectionHeader } from '@/ui/profile';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { TextField } from '@/ui/text-field';
import { makeStyles } from '@/ui/theme-provider';

/** Buscar personas (T-19): por usuario, nombre o gym. Sin nada escrito, la gente de tu gym. */
export default function BuscarScreen() {
  const styles = useStyles();
  const [text, setText] = useState('');
  const query = useDebounced(text.trim(), 300);
  const results = useSearchPeople(query);
  const suggestions = useSuggestions();
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);
  // Al borrar lo escrito las sugerencias vuelven enseguida, sin esperar.
  const isSearching = query !== '' && text.trim() !== '';

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} style={styles.screen}>
        <BackLink />
        <ScreenHeader title="Buscar personas" titleVariant="name" />
        <TextField
          label="Buscar"
          placeholder="Nombre, usuario o gym"
          value={text}
          onChangeText={setText}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          maxLength={50}
        />
        {isSearching ? (
          <PeopleList
            // Cada búsqueda empieza arriba de todo.
            key={query}
            list={results}
            empty={
              <EmptyState
                icon={UserSearch}
                title="No encontramos a nadie"
                message={`Nadie coincide con “${query}”.`}
              />
            }
            onError={setNotice}
          />
        ) : (
          <PeopleList
            list={suggestions}
            header={<SectionHeader title="De tu gym" />}
            empty={
              <EmptyState
                icon={Search}
                title="Encuentra a tus amigos"
                message="Escribe su nombre, su usuario o el gym donde entrenan."
              />
            }
            onError={setNotice}
          />
        )}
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
