import { Image, Pressable, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check } from 'lucide-react-native';
import type { AthleteSex } from '@/lib/athlete';
import male from '../../assets/athletes/male-portrait.webp';
import female from '../../assets/athletes/female-portrait.webp';
import { Text } from './text';
import { useTheme } from './theme-provider';
import { fonts } from './theme';

export function AthletePicker({
  value,
  onChange,
  error = false,
}: {
  value: AthleteSex | undefined;
  onChange: (sex: AthleteSex) => void;
  error?: boolean;
}) {
  const { colors } = useTheme();
  const portrait = useWindowDimensions().width < 365 ? 52 : 68;
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">Sexo</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>
        {(['male', 'female'] as const).map((sex) => {
          const selected = value === sex;
          return (
            <Pressable
              key={sex}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(sex)}
              style={({ pressed }) => ({ flex: 1, opacity: pressed ? 0.8 : 1 })}
            >
              <LinearGradient
                colors={selected ? ['#ffdc97', '#ff883c'] : [colors.control, colors.control]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  borderRadius: 20,
                  overflow: 'hidden',
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 8,
                  gap: 4,
                  minHeight: 76,
                  borderWidth: 1.5,
                  borderColor: selected ? '#ff7026' : 'transparent',
                }}
              >
                <Image
                  source={sex === 'male' ? male : female}
                  style={{
                    width: portrait,
                    height: portrait,
                    alignSelf: 'flex-end',
                    marginLeft: -8,
                  }}
                />
                <Text
                  variant="label"
                  style={{
                    flexShrink: 1,
                    fontFamily: fonts.textMedium,
                    color: selected ? '#381b0b' : colors.text,
                  }}
                >
                  {sex === 'male' ? 'Hombre' : 'Mujer'}
                </Text>
                {selected && (
                  <View
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      borderRadius: 12,
                      backgroundColor: '#391c10',
                      padding: 3,
                    }}
                  >
                    <Check size={12} strokeWidth={3} color="#fff" />
                  </View>
                )}
              </LinearGradient>
            </Pressable>
          );
        })}
      </View>
      {error && (
        <Text accessibilityRole="alert" tone="danger" variant="caption">
          Elige Hombre o Mujer para continuar.
        </Text>
      )}
    </View>
  );
}
