import { saveRoutineRequestSchema } from '@forge/shared';
import { router, useNavigation, usePreventRemove } from 'expo-router';
import { ArrowDown, ArrowUp, Plus, Trash2, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, TextInput, View } from 'react-native';

import { ask } from '@/lib/dialog';
import { muscleGroupLabels } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import {
  MAX_ROUTINE_EXERCISES,
  useRoutineDraft,
  useSaveRoutine,
  type DraftItem,
} from '@/lib/routines';
import { BackLink } from '@/ui/back-link';
import { LightButton } from '@/ui/buttons';
import { Emblem } from '@/ui/emblem';
import { Plate } from '@/ui/plate';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { iconSize, radius, size, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Touch } from '@/ui/touch';
import { ExerciseSection, Stepper } from '@/ui/workout';

type Errors = { title?: string; description?: string; items?: string; root?: string };

/** Crear o editar una rutina (T-13). El borrador vive en `useRoutineDraft`. */
export default function EditarRutinaScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const { id, title, description, items, dirty, setText } = useRoutineDraft();
  const save = useSaveRoutine();
  const [errors, setErrors] = useState<Errors>({});

  usePreventRemove(dirty, ({ data }) =>
    ask('¿Salir sin guardar?', 'Se pierden los cambios de esta rutina.', [
      { text: 'Seguir editando', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ]),
  );

  const onSave = async () => {
    const parsed = saveRoutineRequestSchema.safeParse({
      title,
      description: description.trim() || undefined,
      items: items.map(({ notes, ...item }) => ({ ...item, notes: notes.trim() || undefined })),
    });
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'title' || field === 'description' || field === 'items') {
          next[field] ??= issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});
    try {
      const routine = await save.mutateAsync({ id, input: parsed.data });
      // Recién cuando el borrador queda limpio se puede salir sin preguntar.
      useRoutineDraft.setState({ dirty: false });
      setTimeout(() => {
        if (id) router.back();
        else router.replace(`/rutinas/${routine.id}`);
      }, 0);
    } catch (reason) {
      setErrors({ root: errorMessage(reason) });
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <Screen withTabBar={false} scroll>
        <BackLink />
        <Text variant="title">{id ? 'Editar rutina' : 'Nueva rutina'}</Text>
        <TextField
          label="Nombre"
          placeholder="Push · Pecho, hombro y tríceps"
          value={title}
          onChangeText={(text) => {
            setText({ title: text });
            if (errors.title) setErrors({ ...errors, title: undefined });
          }}
          error={errors.title}
          maxLength={80}
        />
        <TextField
          label="Descripción (opcional)"
          placeholder="Para quién es o cómo hacerla"
          value={description}
          onChangeText={(text) => setText({ description: text })}
          error={errors.description}
          maxLength={500}
        />

        <Text variant="name" accessibilityRole="header" style={styles.count}>
          Ejercicios
        </Text>
        {items.length === 0 ? (
          <Plate>
            <View style={styles.none}>
              <Emblem name="plan" size={64} />
              <View style={styles.noneText}>
                <Text variant="cardTitle">Arma tu lista</Text>
                <Text variant="bodySm" tone="secondary">
                  Agrega ejercicios y elige cuántas series y repeticiones haces de cada uno.
                </Text>
              </View>
            </View>
          </Plate>
        ) : null}
        {items.map((item, index) => (
          <ItemEditor key={item.exerciseId} item={item} index={index} total={items.length} />
        ))}
        {items.length < MAX_ROUTINE_EXERCISES ? (
          <LightButton
            icon={Plus}
            label="Agregar ejercicio"
            onPress={() => router.push({ pathname: '/ejercicios', params: { para: 'rutina' } })}
          />
        ) : null}

        {errors.items && items.length === 0 ? <Text tone="danger">{errors.items}</Text> : null}
        {errors.root ? <Text tone="danger">{errors.root}</Text> : null}
        <PrimaryButton
          label={save.isPending ? 'Guardando…' : 'Guardar rutina'}
          disabled={save.isPending}
          onPress={() => void onSave()}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

function ItemEditor({ item, index, total }: { item: DraftItem; index: number; total: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const exercise = useRoutineDraft((s) => s.exercises[item.exerciseId]);
  const { updateItem, stepItem, move, remove } = useRoutineDraft.getState();
  const id = item.exerciseId;
  const name = exercise?.name ?? 'Ejercicio';
  const muscle = exercise ? `${muscleGroupLabels[exercise.muscleGroup]} · ` : '';
  // En los ejercicios por tiempo el objetivo son segundos.
  const timed = exercise?.trackingType === 'time';
  const step = timed ? 5 : 1;

  return (
    <ExerciseSection
      name={name}
      subtitle={`${muscle}${index + 1} de ${total}`}
      actions={
        <View style={styles.actions}>
          <SmallAction
            icon={ArrowUp}
            label={`Subir ${name}`}
            disabled={index === 0}
            onPress={() => move(id, -1)}
          />
          <SmallAction
            icon={ArrowDown}
            label={`Bajar ${name}`}
            disabled={index === total - 1}
            onPress={() => move(id, 1)}
          />
          <SmallAction icon={Trash2} label={`Quitar ${name}`} onPress={() => remove(id)} />
        </View>
      }
    >
      <View style={styles.steppers}>
        <Stepper
          label="Series"
          value={String(item.targetSets)}
          onMinus={() => stepItem(id, 'targetSets', -1)}
          onPlus={() => stepItem(id, 'targetSets', 1)}
        />
        <Stepper
          label={timed ? 'Segundos' : 'Reps'}
          value={String(item.targetReps)}
          onMinus={() => stepItem(id, 'targetReps', -step)}
          onPlus={() => stepItem(id, 'targetReps', step)}
        />
      </View>
      <TextInput
        value={item.notes}
        onChangeText={(notes) => updateItem(id, { notes })}
        placeholder="Nota (opcional): agarre, ritmo, descanso…"
        placeholderTextColor={colors.textTertiary}
        accessibilityLabel={`Nota de ${name}`}
        maxLength={200}
        style={styles.note}
      />
    </ExerciseSection>
  );
}

type SmallActionProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

function SmallAction({ icon: Icon, label, onPress, disabled = false }: SmallActionProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Touch
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={styles.smallAction}
    >
      <Icon color={colors.textSecondary} size={iconSize.row} />
    </Touch>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1, backgroundColor: colors.bg },
  none: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  noneText: { flex: 1, gap: 2 },
  count: { paddingTop: space.lg },
  // Los íconos llegan al margen; su zona de toque lo pasa.
  actions: { flexDirection: 'row', marginTop: -space.sm, marginRight: -space.md },
  smallAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  steppers: { flexDirection: 'row', gap: space.xl },
  note: {
    ...type.bodySm,
    minHeight: size.touch,
    paddingHorizontal: space.md,
    borderRadius: radius.control,
    outlineWidth: 0,
    backgroundColor: colors.control,
    color: colors.text,
  },
}));
