import { trackLines, type Coordinates } from '@forge/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, View, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Image, Path } from 'react-native-svg';

import { Avatar } from './avatar';
import { SpotBubble } from './spot-bubble';
import {
  areaBorder,
  areaOpacity,
  cityZoom,
  faceSize,
  followZoom,
  type TerritoryMapProps,
} from './territory-map.types';
import { Text } from './text';
import { radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';
import { Touch } from './touch';

export type { MapArea, MapSpot } from './territory-map.types';

/**
 * El mapa en la vista previa del navegador, donde MapLibre no corre: los mismos territorios y el
 * mismo recorrido sobre las calles de OpenStreetMap. Se arrastra y se acerca con la rueda.
 */

const TILE = 256;
/** Las calles, casi sin color: en el teléfono el mapa ya viene así. */
const day = { position: 'absolute', filter: 'saturate(0.3) brightness(1.04)' } satisfies ViewStyle;
const night = {
  position: 'absolute',
  filter: 'invert(1) hue-rotate(180deg) saturate(0.25) brightness(0.85)',
} satisfies ViewStyle;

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
  zoom: wanted = cityZoom,
  trip = 0,
  spots = [],
  onSpot,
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
  // Los niveles de MapLibre son para cuadros de 512: acá son de 256.
  let zoom = follow ? followZoom : wanted + 1;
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
  // Lo que movió la persona vale hasta que el mapa va a otro lado.
  const trail = `${center.lat},${center.lng},${wanted},${trip}`;
  const [moved, setMoved] = useState<(Coordinates & { zoom: number; trail: string }) | null>(null);
  if (moved?.trail === trail && !follow) {
    middle = { lat: moved.lat, lng: moved.lng };
    zoom = moved.zoom;
  }
  const now = { ...middle, zoom, trail, width, height };
  const live = useRef(now);
  const grabbed = useRef(now);
  useEffect(() => {
    live.current = now;
  });
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.hypot(dx, dy) > 4,
        onPanResponderGrant: () => {
          grabbed.current = live.current;
        },
        onPanResponderMove: (_, { dx, dy }) => {
          const from = grabbed.current;
          const { x, y } = worldPixels(from, from.zoom);
          setMoved({
            ...fromPixels(x - dx, y - dy, from.zoom),
            zoom: from.zoom,
            trail: from.trail,
          });
        },
      }),
    [],
  );
  const onWheel = ({ nativeEvent }: { nativeEvent: WheelEvent }) => {
    const from = live.current;
    const next = Math.min(18, Math.max(1, from.zoom - nativeEvent.deltaY / 250));
    // Lo que está bajo el puntero se queda quieto.
    const [dx, dy] = [nativeEvent.offsetX - from.width / 2, nativeEvent.offsetY - from.height / 2];
    const { x, y } = worldPixels(from, from.zoom);
    const scale = 2 ** (next - from.zoom);
    setMoved({
      ...fromPixels((x + dx) * scale - dx, (y + dy) * scale - dy, next),
      zoom: next,
      trail: from.trail,
    });
  };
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
    const timer = setTimeout(
      () =>
        onMove({
          minLat: southEast.lat,
          maxLat: northWest.lat,
          minLng: northWest.lng,
          maxLng: southEast.lng,
        }),
      200,
    );
    return () => clearTimeout(timer);
    // `onMove` cambia en cada dibujo: solo importa cuándo se movió el mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, zoom, width, height]);

  const level = Math.max(0, Math.round(zoom));
  const across = 2 ** level;
  const side = TILE * 2 ** (zoom - level);
  const tiles: { key: string; x: number; y: number; href: string }[] = [];
  if (width > 0) {
    for (let x = Math.floor(left / side); x * side < left + width; x += 1) {
      for (let y = Math.floor(top / side); y * side < top + height; y += 1) {
        if (y < 0 || y >= across) continue;
        tiles.push({
          key: `${level}-${x}-${y}`,
          x: x * side - left,
          y: y * side - top,
          href: `https://tile.openstreetmap.org/${level}/${((x % across) + across) % across}/${y}.png`,
        });
      }
    }
  }
  const user = worldPixels(last ?? center, zoom);

  return (
    <View
      {...pan.panHandlers}
      {...{ onWheel }}
      style={[styles.frame, style]}
      onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}
    >
      <Svg width={width} height={height} style={scheme === 'dark' ? night : day}>
        {tiles.map(({ key, ...tile }) => (
          // Medio píxel de más: sin él se ven las juntas.
          <Image key={key} {...tile} width={side + 0.5} height={side + 0.5} />
        ))}
      </Svg>
      <Pressable
        accessible={false}
        onPress={({ nativeEvent }) => {
          // En el navegador llega el evento del mouse, sin `locationX`.
          const { offsetX, offsetY } = nativeEvent as unknown as MouseEvent;
          onPress?.(fromPixels(left + offsetX, top + offsetY, zoom));
        }}
      >
        <Svg width={width} height={height}>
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
      {spots.map(({ key, ...spot }) => {
        const { x, y } = worldPixels(spot.center, zoom);
        return (
          <Touch
            key={key}
            accessibilityRole="button"
            accessibilityLabel={spot.label}
            onPress={() => onSpot?.(key)}
            style={[styles.spot, { left: x - left, top: y - top }]}
          >
            <SpotBubble {...spot} />
          </Touch>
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
  spot: { position: 'absolute', transform: [{ translateX: '-50%' }, { translateY: '-50%' }] },
  credit: { position: 'absolute', right: space.sm },
  creditTop: { top: space.lg },
  creditBottom: { bottom: space.xs },
}));
