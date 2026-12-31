import { View } from 'react-native';

/** Reflejos concéntricos detrás del objeto destacado. */
export function Ripples() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', right: 26, top: 20 }}>
      {[340, 296, 252, 208].map((size) => (
        <View
          key={size}
          style={{
            position: 'absolute',
            width: size,
            height: size,
            top: -size / 2,
            right: -size / 2,
            borderRadius: size / 2,
            borderWidth: 22,
            borderColor: '#FFFFFF0C',
          }}
        />
      ))}
    </View>
  );
}
