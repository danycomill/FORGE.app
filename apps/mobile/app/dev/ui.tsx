import { X } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  ButtonsSection,
  ColorsSection,
  FieldsSection,
  PiecesSection,
  StatesSection,
  TypeSection,
} from '@/features/dev-ui/basics';
import {
  CompartirSection,
  DuelosSection,
  EntrenoSection,
  ForjaSection,
  LigasSection,
  PerfilSection,
  SocialSection,
} from '@/features/dev-ui/screens';
import { goBack } from '@/ui/back-link';
import { IconButton } from '@/ui/buttons';
import { BottomSheet, Toast } from '@/ui/feedback';
import { Chip } from '@/ui/pill';
import { PrimaryButton } from '@/ui/primary-button';
import { Screen } from '@/ui/screen';
import { ScreenHeader } from '@/ui/screen-header';
import { Text } from '@/ui/text';
import { space } from '@/ui/theme';
import { makeStyles } from '@/ui/theme-provider';
import { ThemeSwitch } from '@/ui/theme-switch';

/** Catálogo del design system (T-04). Solo existe en desarrollo: `__DEV__` la protege en el layout. */
export default function DevUiScreen() {
  const styles = useStyles();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toast, setToast] = useState<'success' | 'error' | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  // De a una: con todas montadas, en desarrollo el cambio de tema tardaba dos segundos.
  const pages = {
    Forja: <ForjaSection />,
    Entreno: <EntrenoSection />,
    Ligas: <LigasSection />,
    Duelos: <DuelosSection />,
    Perfil: <PerfilSection />,
    Compartir: <CompartirSection />,
    Social: <SocialSection />,
    Botones: (
      <ButtonsSection
        onToast={() => setToast('success')}
        onError={() => setToast('error')}
        onSheet={() => setSheetOpen(true)}
      />
    ),
    Piezas: <PiecesSection />,
    Estados: (
      <>
        <FieldsSection />
        <StatesSection />
      </>
    ),
    Letra: <TypeSection />,
    Colores: <ColorsSection />,
  };
  const [page, setPage] = useState<keyof typeof pages>('Forja');

  return (
    <View style={styles.root}>
      <Screen scroll withTabBar={false}>
        <ScreenHeader
          title="Design system"
          subtitle="Solo desarrollo"
          right={<IconButton icon={X} accessibilityLabel="Cerrar" onPress={goBack} />}
        />
        <ThemeSwitch />
        <View style={styles.pages}>
          {(Object.keys(pages) as (keyof typeof pages)[]).map((name) => (
            <Chip key={name} label={name} selected={name === page} onPress={() => setPage(name)} />
          ))}
        </View>
        {pages[page]}
      </Screen>

      <BottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="¿Terminar el entreno?"
      >
        <Text tone="secondary">Se publica en tu perfil con el volumen y los récords.</Text>
        <PrimaryButton label="Terminar y publicar" onPress={() => setSheetOpen(false)} />
      </BottomSheet>
      <Toast
        visible={toast !== null}
        tone={toast ?? 'success'}
        message={toast === 'error' ? 'No pudimos guardar el cambio.' : 'Récord nuevo: 85 kg × 6'}
        onHide={hideToast}
      />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  pages: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
}));
