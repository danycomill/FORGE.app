import { formatDay, formatNumber, type EnergyUnit, type MealPlan } from '@forge/shared';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Linking, View } from 'react-native';

import { mealPlanLabels, useEnergy } from '@/features/food/labels';
import { useToday } from '@/lib/clock';
import { ask } from '@/lib/dialog';
import { eraseFood, exportFood, importFood, setPrefs, useFood, usePrefs } from '@/lib/food';
import { plural } from '@/lib/labels';
import { goalOf } from '@/features/food/days';
import { BackLink } from '@/ui/back-link';
import { Toast } from '@/ui/feedback';
import { Chip } from '@/ui/pill';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { SegmentedControl } from '@/ui/segmented-control';
import { SettingsGroup, SettingsRow } from '@/ui/settings-group';
import { Text } from '@/ui/text';
import { iconSize, space } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/theme-provider';
import { Toggle } from '@/ui/toggle';

const units = [
  { value: 'kcal', label: 'kcal' },
  { value: 'kJ', label: 'kJ' },
] as const satisfies readonly { value: EnergyUnit; label: string }[];
const WATER = [1500, 2000, 2500, 3000, 3500];
const GLASS = [200, 250, 330, 500];
const plans = Object.keys(mealPlanLabels) as MealPlan[];

type Notice = { message: string; tone: 'success' | 'error' };

/** Ajustes de Comida: unidades, comidas, agua y el respaldo. */
export default function AjustesComidaScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const energy = useEnergy();
  const today = useToday();
  const prefs = usePrefs();
  const profile = useFood((s) => s.profile);
  const [notice, setNotice] = useState<Notice | null>(null);
  const hide = useCallback(() => setNotice(null), []);
  const goal = goalOf(undefined, profile, today);

  const copy = async () => {
    const { text, since } = exportFood();
    try {
      const { setStringAsync } = await import('expo-clipboard');
      await setStringAsync(text);
      setNotice({
        tone: 'success',
        message: since
          ? `Copiado desde el ${formatDay(new Date(`${since}T12:00:00`))}: antes de eso no entra`
          : 'Copiado. Pégalo en una nota y guárdala',
      });
    } catch {
      setNotice({ tone: 'error', message: 'No pudimos copiarlo. Prueba de nuevo.' });
    }
  };

  const paste = async () => {
    try {
      const { getStringAsync } = await import('expo-clipboard');
      const count = importFood(await getStringAsync());
      setNotice(
        count === null
          ? { tone: 'error', message: 'Lo que copiaste no es un respaldo de Comida.' }
          : { tone: 'success', message: `Listo: ${plural(count, 'día', 'días')} recuperados` },
      );
    } catch {
      setNotice({ tone: 'error', message: 'No pudimos leer lo que copiaste.' });
    }
  };

  const erase = () =>
    ask(
      '¿Borrar todo lo de Comida?',
      'Se borran tus días, recetas, alimentos y pesos de este teléfono. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: () => {
            eraseFood();
            setNotice({ tone: 'success', message: 'Borrado' });
          },
        },
      ],
    );

  return (
    <View style={styles.root}>
      <Screen withTabBar={false} scroll>
        <BackLink />
        <ScreenHeader title="Ajustes de Comida" />
        <SettingsGroup title="Tu meta">
          <SettingsRow
            title={goal ? energy.full(goal) : 'Calcular mi meta'}
            detail={goal ? 'Peso, actividad y macros' : 'Seis datos y listo'}
            onPress={() => router.push('/comida/meta')}
          />
          <SettingsRow
            title="Sumar lo que me muevo"
            detail="Si entrenas, ese día puedes comer más"
            right={
              <Toggle
                accessibilityLabel="Sumar lo que me muevo"
                value={prefs.addBurned}
                onValueChange={(addBurned) => setPrefs({ addBurned })}
              />
            }
          />
        </SettingsGroup>

        <SettingsGroup title="Cómo repartes tus comidas">
          {plans.map((plan) => (
            <SettingsRow
              key={plan}
              title={mealPlanLabels[plan].title}
              detail={mealPlanLabels[plan].detail}
              right={
                prefs.plan === plan ? <Check color={colors.fire} size={iconSize.tab} /> : <View />
              }
              accessibilityLabel={`${mealPlanLabels[plan].title}${prefs.plan === plan ? ', elegido' : ''}`}
              onPress={() => setPrefs({ plan })}
            />
          ))}
        </SettingsGroup>

        <View style={styles.block}>
          <Text variant="label" tone="secondary">
            Energía en
          </Text>
          <SegmentedControl
            options={units}
            value={prefs.unit}
            onChange={(unit) => setPrefs({ unit })}
          />
        </View>
        <View style={styles.block}>
          <Text variant="label" tone="secondary">
            Agua por día
          </Text>
          <View style={styles.chips}>
            {WATER.map((ml) => (
              <Chip
                key={ml}
                label={`${formatNumber(ml / 1000, 1)} l`}
                selected={prefs.waterGoalMl === ml}
                onPress={() => setPrefs({ waterGoalMl: ml })}
              />
            ))}
          </View>
        </View>
        <View style={styles.block}>
          <Text variant="label" tone="secondary">
            Tu vaso
          </Text>
          <View style={styles.chips}>
            {GLASS.map((ml) => (
              <Chip
                key={ml}
                label={`${ml} ml`}
                selected={prefs.glassMl === ml}
                onPress={() => setPrefs({ glassMl: ml })}
              />
            ))}
          </View>
        </View>

        <SettingsGroup
          title="Tus datos"
          footer="Lo que comes se guarda solo en este teléfono. Si lo cambias o borras la app, se pierde: copia un respaldo antes."
        >
          <SettingsRow title="Copiar respaldo" onPress={() => void copy()} />
          <SettingsRow
            title="Pegar respaldo"
            detail="Se suma a lo que ya tienes"
            onPress={() => void paste()}
          />
          <SettingsRow danger title="Borrar todo lo de Comida" onPress={erase} />
        </SettingsGroup>

        <SettingsGroup
          title="De dónde salen los datos"
          footer="Al buscar un producto, lo que escribes se envía a Open Food Facts."
        >
          <SettingsRow
            role="link"
            title="Open Food Facts"
            detail="Productos envasados, con licencia ODbL"
            onPress={() => void Linking.openURL('https://world.openfoodfacts.org')}
          />
          <SettingsRow
            role="link"
            title="USDA FoodData Central"
            detail="Los alimentos básicos"
            onPress={() => void Linking.openURL('https://fdc.nal.usda.gov')}
          />
        </SettingsGroup>
      </Screen>
      <Toast
        visible={notice !== null}
        message={notice?.message ?? ''}
        tone={notice?.tone}
        onHide={hide}
      />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  root: { flex: 1 },
  block: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
}));
