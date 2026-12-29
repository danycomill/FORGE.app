import { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { logoColors } from './theme';
import { useTheme } from './theme-provider';

/**
 * El logo (lienzo "FORGE — Logo"): el anillo de brasa es la O. Son trazos y no texto, así sale igual
 * con cualquier tamaño de letra del sistema.
 */

/** F, R, G y E de Unbounded Black, con la línea de base en 72. */
const letters =
  'M18.6 47.8L18.6 26.3L73.4 26.3L73.4 47.8L18.6 47.8ZM6-3L75.4-3L75.4 18.5L20 18.5L31.8 7L31.8 72L6 72L6-3ZM180.6 47L180.6 29.1L205.8 29.1Q209.6 29.1 211.7 27.3Q213.8 25.5 213.8 22.1L213.8 22.1Q213.8 18.7 211.7 16.9Q209.6 15.1 205.8 15.1L205.8 15.1L177.0 15.1L188.6 3.5L188.6 72L162.8 72L162.8-3L209.8-3Q218.8-3 225.5 0.1Q232.3 3.3 236.0 8.9Q239.8 14.5 239.8 22.1L239.8 22.1Q239.8 29.5 236.0 35.1Q232.3 40.8 225.5 43.9Q218.8 47 209.8 47L209.8 47L180.6 47ZM213.3 72L189.4 36.9L217.9 36.9L242.8 72L213.3 72ZM316.5 39.6L327.4 39.6Q327.0 46.2 324.6 52.3Q322.3 58.5 317.7 63.4Q313.2 68.2 306.2 71Q299.2 73.8 289.6 73.8L289.6 73.8Q280.9 73.8 273.1 71.3Q265.4 68.8 259.4 63.9Q253.5 58.9 250.1 51.5Q246.7 44.2 246.7 34.5L246.7 34.5Q246.7 24.8 250.1 17.4Q253.5 10.1 259.6 5.1Q265.7 0.2 273.7-2.3Q281.7-4.8 291.0-4.8L291.0-4.8Q304.0-4.8 313.2-1.0Q322.5 2.9 328.1 9.6Q333.8 16.3 335.6 25.1L335.6 25.1L309.7 25.1Q308.8 22.3 306.1 20.3Q303.5 18.4 299.7 17.3Q295.9 16.3 291.2 16.3L291.2 16.3Q285.4 16.3 281.2 18.3Q277.0 20.2 274.7 24.2Q272.5 28.2 272.5 34.5L272.5 34.5Q272.5 40.9 275.0 45.1Q277.6 49.3 282.3 51.3Q287.1 53.3 293.6 53.3L293.6 53.3Q299.9 53.3 304.8 51.8Q309.7 50.4 312.7 47.3Q315.8 44.3 316.5 39.6L316.5 39.6ZM319.0 49.6L295.2 49.6L295.2 31.9L336.2 31.9L336.2 72L318.3 72L314.5 43.3L319.0 49.6ZM356.4 25.6L412.9 25.6L412.9 43.4L356.4 43.4L356.4 25.6ZM369.5 6.6L374.1 34.5L369.5 62.4L359.7 51.6L416.6 51.6L416.6 72L344.0 72L349.5 34.5L344.0-3L416.1-3L416.1 17.4L359.7 17.4L369.5 6.6Z';
const width = 421;
/** Con el margen que la G redonda se sale de las rectas. */
const top = -5;
const height = 79;
const ringX = 82.1;
const ringScale = 0.72;

type LogoProps = {
  /** Alto de las letras. */
  size: number;
  /** Un color para todo, sobre fotos o sobre la brasa. Sin esto, letras del tema y anillo de brasa. */
  tint?: string;
  /** Las letras sobre un fondo que no es el del tema. */
  ink?: string;
  /** La chispa, cuando va de otro color que el anillo. */
  dot?: string;
};

export function Logo({ size, tint, ink, dot }: LogoProps) {
  const { colors } = useTheme();
  const spark = dot ?? tint ?? (ink ? logoColors.dot : colors.logoDot);
  return (
    <Svg
      width={(size * width) / height}
      height={size}
      viewBox={`0 ${top} ${width} ${height}`}
      accessibilityRole="image"
      accessibilityLabel="FORGE"
    >
      <Path d={letters} fill={tint ?? ink ?? colors.text} />
      <G transform={`translate(${ringX} 0) scale(${ringScale}) translate(-10 -10)`}>
        <Ring tint={tint} dot={spark} />
      </G>
    </Svg>
  );
}

function Ring({ tint, dot }: { tint?: string; dot: string }) {
  // Dos logos en la misma pantalla no pueden compartir el id del degradé.
  const id = `brasa${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="22" y1="98" x2="98" y2="22">
          <Stop offset="0" stopColor={logoColors.ember} />
          <Stop offset="0.45" stopColor={logoColors.fire} />
          <Stop offset="0.85" stopColor={logoColors.amber} />
        </LinearGradient>
      </Defs>
      <Path
        d="M98 60 A38 38 0 1 1 60 22"
        fill="none"
        stroke={tint ?? `url(#${id})`}
        strokeWidth={24}
        strokeLinecap="round"
      />
      <Circle cx={86.9} cy={33.1} r={9} fill={dot} />
    </>
  );
}
