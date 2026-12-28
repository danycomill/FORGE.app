import { createGymRequestSchema, formatDistance, type Coordinates, type Gym } from '@forge/shared';
import { Check, LocateFixed, MapPin, Plus, Search } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { z } from 'zod';

import { useCreateGym, useGyms } from '@/lib/gyms';
import { currentLocation, locateAddress } from '@/lib/location';
import { errorMessage } from '@/lib/query';
import { LightButton } from '@/ui/buttons';
import { Skeleton } from '@/ui/feedback';
import { PrimaryButton } from '@/ui/primary-button';
import { SegmentedControl } from '@/ui/segmented-control';
import { Text } from '@/ui/text';
import { TextField } from '@/ui/text-field';
import { iconSize, radius, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';

type GymPickerProps = {
  value: Gym | null;
  /** Tocar el elegido lo quita. */
  onChange: (gym: Gym | null) => void;
  /**
   * El formulario de agregar está abierto. Tiene sus propios botones: la pantalla esconde los suyos,
   * porque seguir desde ahí descarta lo escrito.
   */
  creating: boolean;
  onCreatingChange: (creating: boolean) => void;
  disabled?: boolean;
};

/** Buscar, encontrar cerca o crear un gym (T-10). Se usa en el onboarding y en Ajustes. */
export function GymPicker({
  value,
  onChange,
  creating,
  onCreatingChange,
  disabled = false,
}: GymPickerProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [near, setNear] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const gyms = useGyms(query, near);

  // Espera a que deje de escribir: un pedido por búsqueda y no por letra.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  async function findNear() {
    Keyboard.dismiss();
    setNotice(null);
    setLocating(true);
    const location = await currentLocation({ ask: true });
    setLocating(false);
    if (location) setNear(location);
    else setNotice('No pudimos ver tu ubicación. Revisa el permiso o busca por nombre.');
  }

  if (creating) {
    return (
      <CreateGym
        initialName={text.trim()}
        onCancel={() => onCreatingChange(false)}
        onCreated={(gym) => {
          onCreatingChange(false);
          setText(gym.name);
          onChange(gym);
        }}
      />
    );
  }

  // El elegido queda siempre a la vista, aunque no esté en esta búsqueda.
  const found = gyms.data?.items ?? [];
  const items = value && !found.some((gym) => gym.id === value.id) ? [value, ...found] : found;

  return (
    <>
      <TextField
        label="Buscar gym"
        placeholder="Nombre, dirección o ciudad"
        value={text}
        onChangeText={setText}
        autoCorrect={false}
        maxLength={80}
      />
      <Pressable
        accessibilityRole="button"
        disabled={locating}
        onPress={() => void findNear()}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <LocateFixed color={colors.fire} size={iconSize.row} />
        <Text variant="cardTitle" tone="fire">
          {locating ? 'Buscando cerca…' : near ? 'Actualizar mi ubicación' : 'Ver los más cercanos'}
        </Text>
      </Pressable>
      {notice ? (
        <Text variant="bodySm" tone="secondary" accessibilityLiveRegion="polite">
          {notice}
        </Text>
      ) : null}

      {items.map((gym) => {
        const selected = gym.id === value?.id;
        return (
          <Pressable
            key={gym.id}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => {
              // Elegir cierra el teclado del buscador: si no, tapa el botón de abajo.
              Keyboard.dismiss();
              onChange(selected ? null : gym);
            }}
            style={[styles.row, selected && styles.rowSelected]}
          >
            <View style={styles.flex}>
              <Text variant="cardTitle">{gym.name}</Text>
              <Text variant="bodySm" tone="secondary">
                {gym.address} · {gym.city}
              </Text>
            </View>
            {selected ? (
              <Check color={colors.fire} size={iconSize.button} />
            ) : gym.distanceM !== undefined ? (
              <Text variant="bodySm" tone="tertiary">
                {formatDistance(gym.distanceM)}
              </Text>
            ) : null}
          </Pressable>
        );
      })}

      {gyms.isPending ? (
        <>
          <Skeleton height={68} />
          <Skeleton height={68} />
        </>
      ) : gyms.error ? (
        <>
          <Text tone="danger">{errorMessage(gyms.error)}</Text>
          <LightButton
            label={gyms.isFetching ? 'Cargando…' : 'Reintentar'}
            disabled={gyms.isFetching}
            onPress={() => void gyms.refetch()}
          />
        </>
      ) : found.length === 0 ? (
        <View style={styles.empty}>
          <Search color={colors.textTertiary} size={iconSize.button} />
          <Text tone="secondary" style={styles.centered}>
            {query
              ? 'No encontramos ese gym. Agrégalo y queda para todos.'
              : 'Todavía no hay gyms.'}
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => onCreatingChange(true)}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <Plus color={colors.fire} size={iconSize.row} />
        <Text variant="cardTitle" tone="fire">
          Mi gym no está: agregarlo
        </Text>
      </Pressable>
    </>
  );
}

const places = [
  { value: 'address', label: 'Usar la dirección' },
  { value: 'here', label: 'Estoy ahí ahora' },
] as const;

const fieldsSchema = createGymRequestSchema.omit({ lat: true, lng: true });
type Fields = { name: string; address: string; city: string; country: string };

const inputs = [
  { key: 'name', label: 'Nombre del gym', placeholder: 'Ej.: Iron Club Palermo' },
  { key: 'address', label: 'Dirección', placeholder: 'Calle y número' },
  { key: 'city', label: 'Ciudad', placeholder: 'Ej.: Bogotá' },
  { key: 'country', label: 'País', placeholder: 'Ej.: Colombia' },
] as const;

function CreateGym({
  initialName,
  onCancel,
  onCreated,
}: {
  initialName: string;
  onCancel: () => void;
  onCreated: (gym: Gym) => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const create = useCreateGym();
  const [fields, setFields] = useState<Fields>({
    name: initialName,
    address: '',
    city: '',
    country: '',
  });
  const [place, setPlace] = useState<'address' | 'here'>('address');
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    Keyboard.dismiss();
    setError(null);
    const parsed = fieldsSchema.safeParse(fields);
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      setErrors({
        name: fieldErrors.name?.[0],
        address: fieldErrors.address?.[0],
        city: fieldErrors.city?.[0],
        country: fieldErrors.country?.[0],
      });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const { address, city, country } = parsed.data;
      const location =
        place === 'here'
          ? await currentLocation({ ask: true })
          : await locateAddress(`${address}, ${city}, ${country}`);
      if (!location) {
        setError(
          place === 'here'
            ? 'No pudimos ver tu ubicación. Revisa el permiso o usa la dirección.'
            : 'No encontramos esa dirección. Revísala, o agrega el gym cuando estés ahí.',
        );
        return;
      }
      onCreated(await create.mutateAsync({ ...parsed.data, ...location }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <View style={styles.formTitle}>
        <MapPin color={colors.fire} size={iconSize.row} />
        <Text variant="cardTitle">Agregar un gym</Text>
      </View>
      {inputs.map(({ key, label, placeholder }) => (
        <TextField
          key={key}
          label={label}
          placeholder={placeholder}
          value={fields[key]}
          onChangeText={(text) => setFields((current) => ({ ...current, [key]: text }))}
          error={errors[key]}
        />
      ))}
      <Text variant="label" tone="secondary">
        Dónde queda
      </Text>
      <SegmentedControl
        options={places}
        value={place}
        onChange={(next) => {
          setPlace(next);
          setError(null);
        }}
      />
      <Text variant="bodySm" tone="tertiary">
        {place === 'here'
          ? 'Es lo más exacto: usamos el lugar donde estás ahora.'
          : 'Buscamos el lugar en el mapa con la dirección que escribiste.'}{' '}
        Con ese punto se verifican los entrenos.
      </Text>
      {error ? <Text tone="danger">{error}</Text> : null}
      <PrimaryButton
        label={busy ? 'Agregando…' : 'Agregar gym'}
        disabled={busy}
        onPress={() => void submit()}
      />
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={onCancel}
        style={({ pressed }) => [styles.action, styles.cancel, pressed && styles.pressed]}
      >
        <Text variant="cardTitle" tone="secondary">
          Volver a la búsqueda
        </Text>
      </Pressable>
    </>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  centered: { textAlign: 'center' },
  action: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  cancel: { justifyContent: 'center' },
  formTitle: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.item,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowSelected: { borderColor: colors.fire, backgroundColor: colors.hotSurface },
}));
