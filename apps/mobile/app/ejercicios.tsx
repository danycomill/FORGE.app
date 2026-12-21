import { muscleGroups, type Exercise, type MuscleGroup } from '@forge/shared';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, View } from 'react-native';

import { equipmentLabels, muscleGroupLabels } from '@/lib/labels';
import { loadCatalog, useWorkout } from '@/lib/workout';
import { Chip } from '@/ui/pill';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { radius, size, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

/** Sin mayúsculas ni acentos, igual que la búsqueda de la API. */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** Selector de ejercicios (T-11): hoja con búsqueda y filtro por grupo muscular. */
export default function EjerciciosScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const catalog = useWorkout((s) => s.catalog);
  // El selector devuelve algo estable; derivar acá evita un array nuevo en cada render.
  const current = useWorkout((s) => s.active?.exercises);
  const inWorkout = useMemo(() => current?.map((e) => e.exerciseId) ?? [], [current]);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<MuscleGroup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Object.keys(catalog).length === 0);

  // Se actualiza al abrir; sin señal se usa el que quedó guardado.
  useEffect(() => {
    loadCatalog()
      .then(() => setError(null))
      .catch(() => setError('No pudimos actualizar la lista. Revisa tu conexión.'))
      .finally(() => setLoading(false));
  }, []);

  const items = useMemo(() => {
    const needle = normalize(query);
    return Object.values(catalog)
      .filter((e) => (group ? e.muscleGroup === group : true))
      .filter((e) => !needle || normalize(e.name).includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [catalog, query, group]);

  const pick = (exercise: Exercise) => {
    useWorkout.getState().addExercise(exercise);
    router.back();
  };

  return (
    <View style={styles.sheet}>
      <Text variant="name">Agregar ejercicio</Text>
      <TextField
        label="Buscar"
        placeholder="Nombre del ejercicio"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chips}
      >
        <Chip label="Todos" selected={group === null} onPress={() => setGroup(null)} />
        {muscleGroups.map((g) => (
          <Chip
            key={g}
            label={muscleGroupLabels[g]}
            selected={group === g}
            onPress={() => setGroup(g)}
          />
        ))}
      </ScrollView>

      {error ? (
        <Text variant="bodySm" tone="danger">
          {error}
        </Text>
      ) : null}
      {loading ? <ActivityIndicator color={colors.fire} /> : null}

      <FlatList
        data={items}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          loading ? undefined : (
            <Text tone="secondary" style={styles.empty}>
              No encontramos ese ejercicio.
            </Text>
          )
        }
        renderItem={({ item }) => {
          const added = inWorkout.includes(item.id);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: added }}
              disabled={added}
              onPress={() => pick(item)}
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
                added && styles.added,
              ]}
            >
              <View style={styles.flex}>
                <Text variant="cardTitle">{item.name}</Text>
                <Text variant="bodySm" tone="secondary">
                  {muscleGroupLabels[item.muscleGroup]} · {equipmentLabels[item.equipment]}
                </Text>
              </View>
              {added ? <Check color={colors.fire} size={size.icon} /> : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  sheet: {
    flex: 1,
    gap: space.md,
    paddingTop: space.xxl,
    paddingHorizontal: space.lg,
    backgroundColor: colors.surface,
  },
  // Alto fijo de una fila de chips: si no, la lista de abajo le roba alto o la fila se estira.
  chipsScroll: { flexGrow: 0, flexShrink: 0, height: 44 },
  chips: { gap: space.sm, paddingVertical: space.xs, alignItems: 'center' },
  list: { gap: space.sm, paddingBottom: space.xxxl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  pressed: { opacity: 0.7 },
  added: { opacity: 0.5 },
  flex: { flex: 1 },
  empty: { textAlign: 'center', paddingVertical: space.xxl },
}));
