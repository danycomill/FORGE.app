import { maxZoneHeat, type Coordinates, type LngLat, type TrackPoint } from '@forge/shared';
import type { StyleProp, ViewStyle } from 'react-native';

import type { MapBox } from '@/lib/territory';

export type MapArea = {
  key: string;
  /** El contorno y sus huecos. */
  rings: LngLat[][];
  color: string;
  heat: number;
  center: Coordinates;
  /** La cara de quien es dueño, en el medio. */
  face?: { name: string; uri: string | null };
};

/** Lo conquistado en un lugar, cuando el mapa está tan lejos que las áreas no se distinguen. */
export type MapSpot = {
  key: string;
  center: Coordinates;
  areaM2: number;
  areaLabel: string;
  people: number;
  color: string;
  /** Quién tiene más. */
  face: { name: string; uri: string | null };
  /** Otro más grande lo taparía: queda en un punto hasta que el mapa se acerca. */
  dot: boolean;
  /** Para el lector de pantalla. */
  label: string;
};

export type TerritoryMapProps = {
  /** Lo que se ve al abrir. Al cambiar, el mapa va hasta ahí. */
  center: Coordinates;
  /** Qué tan cerca: 0 es el mundo entero y 13 un barrio. */
  zoom?: number;
  /** Sube para volver a `center` aunque sea el mismo, si la persona movió el mapa. */
  trip?: number;
  spots?: readonly MapSpot[];
  onSpot?: (key: string) => void;
  areas?: readonly MapArea[];
  /** La `key` del área elegida. */
  selected?: string | null;
  track?: readonly TrackPoint[];
  /** Muestra dónde estás. Solo con el permiso ya dado. */
  showUser?: boolean;
  /** El mapa acompaña a la persona. */
  follow?: boolean;
  /** Encuadra el recorrido completo. */
  fitTrack?: boolean;
  onMove?: (box: MapBox) => void;
  onPress?: (point: Coordinates) => void;
  /** El crédito va arriba: abajo lo taparía lo que hay encima del mapa. */
  creditOnTop?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Más caliente, más encendida. */
export const areaOpacity = (heat: number): number => 0.3 + 0.3 * Math.min(1, heat / maxZoneHeat);
export const areaBorder = (isSelected: boolean): number => (isSelected ? 4 : 2);
export const faceSize = 28;
/** Un barrio, y quien corre. */
export const cityZoom = 13;
export const followZoom = 16;
