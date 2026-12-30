import Svg, { Path } from 'react-native-svg';

/**
 * Un trazo de un dibujo sobre la grilla de 48: relleno (`[color, camino]`) o línea
 * (`[color, camino, grosor]`). Se pintan en orden.
 */
export type Stroke = readonly [color: string, path: string, width?: number];
export type Paper = 'paperRed' | 'paperGreen' | 'paperYellow' | 'paperBlue';
export type Art = { paper: Paper; strokes: readonly Stroke[] };

/** Un dibujo propio de Forge. */
export function Drawing({ strokes, size }: { strokes: readonly Stroke[]; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {strokes.map(([color, d, width], index) => (
        <Path
          key={index}
          d={d}
          fill={width ? 'none' : color}
          {...(width
            ? {
                stroke: color,
                strokeWidth: width,
                strokeLinecap: 'round' as const,
                strokeLinejoin: 'round' as const,
              }
            : null)}
        />
      ))}
    </Svg>
  );
}
