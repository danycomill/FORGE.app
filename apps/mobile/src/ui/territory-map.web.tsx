import { trackLines, type Coordinates } from '@forge/shared';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, G, Image, Path, Rect } from 'react-native-svg';

import { Avatar } from './avatar';
import { areaBorder, areaOpacity, faceSize, type TerritoryMapProps } from './territory-map.types';
import { Text } from './text';
import { radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

export type { MapArea } from './territory-map.types';

/**
 * El mapa en la vista previa del navegador, donde MapLibre no corre: los mismos territorios y el
 * mismo recorrido sobre una foto fija de las calles. No se mueve con el dedo; en el teléfono, sí.
 */

const TILE = 256;

const worldPixels = ({ lat, lng }: Coordinates, zoom: number) => {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
};

const fromPixels = (x: number, y: number, zoom: number): Coordinates => {
  const size = TILE * 2 ** zoom;
  return {
    lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI,
    lng: (x / size) * 360 - 180,
  };
};

export function TerritoryMap({
  center,
  areas = [],
  selected = null,
  track = [],
  showUser = false,
  follow = false,
  fitTrack = false,
  onMove,
  onPress,
  creditOnTop = false,
  style,
}: TerritoryMapProps) {
  const { colors, scheme } = useTheme();
  const styles = useStyles();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });

  const last = track.at(-1);
  let middle = follow && last ? last : center;
  let zoom = follow ? 16 : 14;
  if (fitTrack && track.length > 1 && width > 0) {
    const lats = track.map(({ lat }) => lat);
    const lngs = track.map(({ lng }) => lng);
    const [south, north] = [Math.min(...lats), Math.max(...lats)];
    const [west, east] = [Math.min(...lngs), Math.max(...lngs)];
    middle = { lat: (south + north) / 2, lng: (west + east) / 2 };
    for (zoom = 16; zoom > 10; zoom -= 1) {
      const a = worldPixels({ lat: north, lng: west }, zoom);
      const b = worldPixels({ lat: south, lng: east }, zoom);
      if (b.x - a.x < width - 60 && b.y - a.y < height - 60) break;
    }
  }
  const origin = worldPixels(middle, zoom);
  const left = origin.x - width / 2;
  const top = origin.y - height / 2;
  const at = (point: Coordinates) => {
    const { x, y } = worldPixels(point, zoom);
    return `${(x - left).toFixed(1)} ${(y - top).toFixed(1)}`;
  };

  const { lat, lng } = middle;
  useEffect(() => {
    if (!onMove || width === 0) return;
    const { x, y } = worldPixels({ lat, lng }, zoom);
    const northWest = fromPixels(x - width / 2, y - height / 2, zoom);
    const southEast = fromPixels(x + width / 2, y + height / 2, zoom);
    onMove({
      minLat: southEast.lat,
      maxLat: northWest.lat,
      minLng: northWest.lng,
      maxLng: southEast.lng,
    });
    // `onMove` cambia en cada dibujo: solo importa cuándo se movió el mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, zoom, width, height]);

  const tiles: { key: string; x: number; y: number; href: string }[] = [];
  if (width > 0) {
    for (let x = Math.floor(left / TILE); x * TILE < left + width; x += 1) {
      for (let y = Math.floor(top / TILE); y * TILE < top + height; y += 1) {
        tiles.push({
          key: `${x}-${y}`,
          x: x * TILE - left,
          y: y * TILE - top,
          href: `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`,
        });
      }
    }
  }
  const user = worldPixels(last ?? center, zoom);

  return (
    <View style={[styles.frame, style]} onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}>
      <Pressable
        accessible={false}
        onPress={({ nativeEvent }) => {
          // En el navegador llega el evento del mouse, sin `locationX`.
          const { offsetX, offsetY } = nativeEvent as unknown as MouseEvent;
          onPress?.(fromPixels(left + offsetX, top + offsetY, zoom));
        }}
      >
        <Svg width={width} height={height}>
          {tiles.map(({ key, ...tile }) => (
            <Image key={key} {...tile} width={TILE} height={TILE} />
          ))}
          {scheme === 'dark' ? (
            <Rect width={width} height={height} fill={colors.bg} opacity={0.72} />
          ) : null}
          {areas.map(({ key, rings, color, heat }) => (
            <Path
              key={key}
              d={rings
                .map((ring) => `M${ring.map(([x, y]) => at({ lat: y, lng: x })).join('L')}Z`)
                .join('')}
              fill={color}
              fillRule="evenodd"
              fillOpacity={areaOpacity(heat)}
              stroke={color}
              strokeWidth={areaBorder(key === selected)}
              strokeLinejoin="round"
            />
          ))}
          {trackLines(track).map((line) => (
            <Path
              key={line[0]!.at}
              d={`M${line.map(at).join('L')}`}
              fill="none"
              stroke={colors.fire}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {showUser ? (
            <G>
              <Circle cx={user.x - left} cy={user.y - top} r={9} fill={colors.text} />
              <Circle cx={user.x - left} cy={user.y - top} r={6} fill={colors.ice} />
            </G>
          ) : null}
        </Svg>
      </Pressable>
      {areas.map(({ key, center: middlePoint, face }) => {
        if (!face) return null;
        const { x, y } = worldPixels(middlePoint, zoom);
        const half = faceSize / 2 + 2;
        return (
          <View
            key={key}
            pointerEvents="none"
            style={[styles.face, { left: x - left - half, top: y - top - half }]}
          >
            <Avatar name={face.name} uri={face.uri} size={faceSize} />
          </View>
        );
      })}
      <Text
        variant="caption"
        tone="secondary"
        style={[styles.credit, creditOnTop ? styles.creditTop : styles.creditBottom]}
      >
        © OpenStreetMap
      </Text>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  frame: {
    overflow: 'hidden',
    borderRadius: radius.surface,
    backgroundColor: colors.control,
  },
  face: {
    position: 'absolute',
    padding: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  credit: { position: 'absolute', right: space.sm },
  creditTop: { top: space.lg },
  creditBottom: { bottom: space.xs },
}));
