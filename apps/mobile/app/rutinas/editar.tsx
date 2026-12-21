import { saveRoutineRequestSchema } from '@forge/shared';
import { router, useNavigation, usePreventRemove } from 'expo-router';
import { ArrowDown, ArrowUp, Plus, Trash2, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';

import { muscleGroupLabels } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import {
  MAX_ROUTINE_EXERCISES,
  useRoutineDraft,
  useSaveRoutine,
  type DraftItem,
} from '@/lib/routines';
import { BackLink } from '@/ui/back-link';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { radius, size, space, type } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { ExerciseCard, Stepper } from '@/ui/workout';

type Errors = { title?: string; description?: string; items?: string; root?: string };

/** Crear o editar una rutina (T-13). El borrador vive en `useRoutineDraft`. */
export default function EditarRutinaScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const navigation = useNavigation();
  const { id, title, description, items, dirty, setText } = useRoutineDraft();
  const save = useSaveRoutine();
  const [errors, setErrors] = useState<Errors>({});

  usePreventRemove(dirty, ({ data }) =>
    Alert.alert('¿Salir sin guardar?', 'Se pierden los cambios de esta rutina.', [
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
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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

        <Text variant="label" tone="secondary">
          Ejercicios
        </Text>
        {items.map((item, index) => (
          <ItemEditor key={item.exerciseId} item={item} index={index} total={items.length} />
        ))}
        {items.length < MAX_ROUTINE_EXERCISES ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/ejercicios', params: { para: 'rutina' } })}
            style={({ pressed }) => [styles.add, pressed && styles.pressed]}
          >
            <Plus color={colors.fire} size={size.icon} strokeWidth={size.iconStroke} />
            <Text variant="cardTitle" tone="fire">
              Agregar ejercicio
            </Text>
          </Pressable>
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
  const { updateItem, move, remove } = useRoutineDraft.getState();
  const id = item.exerciseId;
  const name = exercise?.name ?? 'Ejercicio';
  const muscle = exercise ? `${muscleGroupLabels[exercise.muscleGroup]} · ` : '';
  // En los ejercicios por tiempo el objetivo son segundos.
  const timed = exercise?.trackingType === 'time';
  const step = timed ? 5 : 1;

  return (
    <ExerciseCard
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
          stacked
          label="Series"
          value={String(item.targetSets)}
          onMinus={() => updateItem(id, { targetSets: item.targetSets - 1 })}
          onPlus={() => updateItem(id, { targetSets: item.targetSets + 1 })}
        />
        <Stepper
          stacked
          label={timed ? 'Segundos' : 'Reps'}
          value={String(item.targetReps)}
          onMinus={() => updateItem(id, { targetReps: item.targetReps - step })}
          onPlus={() => updateItem(id, { targetReps: item.targetReps + step })}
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
    </ExerciseCard>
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.smallAction,
        pressed && styles.pressed,
        disabled && styles.off,
      ]}
    >
      <Icon color={colors.textSecondary} size={size.icon - 4} strokeWidth={2} />
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1, backgroundColor: colors.bg },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
    borderRadius: radius.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.fire,
  },
  pressed: { opacity: 0.7 },
  off: { opacity: 0.3 },
  actions: { flexDirection: 'row', gap: space.xs },
  smallAction: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  steppers: { flexDirection: 'row', justifyContent: 'space-around' },
  note: {
    ...type.bodySm,
    minHeight: 40,
    paddingHorizontal: space.md,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
  },
}));
