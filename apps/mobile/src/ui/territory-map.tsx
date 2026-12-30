import { trackLines } from '@forge/shared';
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  UserLocation,
  type CameraRef,
  type LngLatBounds,
} from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';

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
import { radius, space } from './theme';
import { makeStyles, useTheme } from './theme-provider';

export type { MapArea, MapSpot } from './territory-map.types';

/** Calles de OpenStreetMap servidas por OpenFreeMap: gratis y sin clave. */
const mapStyles = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
};

/** El mapa de Territorio: la ciudad, los territorios con su dueño y el recorrido (T-29, T-30). */
export function TerritoryMap({
  center,
  zoom = cityZoom,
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
  const camera = useRef<CameraRef>(null);

  const areaData = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: areas.map(({ key, rings, color, heat }) => ({
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: rings },
        properties: { color, opacity: areaOpacity(heat), width: areaBorder(key === selected) },
      })),
    }),
    [areas, selected],
  );

  const trackData = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: trackLines(track).map((line) => ({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: line.map(({ lat, lng }) => [lng, lat]) },
        properties: {},
      })),
    }),
    [track],
  );

  const bounds = useMemo<LngLatBounds | null>(() => {
    if (!fitTrack || track.length < 2) return null;
    const lats = track.map(({ lat }) => lat);
    const lngs = track.map(({ lng }) => lng);
    return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
  }, [fitTrack, track]);

  // La primera posición la pone `initialViewState`; después el mapa va hasta el centro nuevo.
  const { lat, lng } = center;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!follow && !fitTrack) camera.current?.flyTo({ center: [lng, lat], zoom });
  }, [lat, lng, zoom, trip, follow, fitTrack]);

  return (
    <View style={[styles.frame, style]}>
      <Map
        style={styles.map}
        mapStyle={mapStyles[scheme]}
        logo={false}
        attribution
        attributionPosition={creditOnTop ? { top: space.lg, right: space.sm } : undefined}
        compass={false}
        touchPitch={false}
        onRegionDidChange={({ nativeEvent }) => {
          const [minLng, minLat, maxLng, maxLat] = nativeEvent.bounds;
          onMove?.({ minLat, maxLat, minLng, maxLng });
        }}
        onPress={({ nativeEvent }) => {
          const [pressLng, pressLat] = nativeEvent.lngLat;
          onPress?.({ lat: pressLat, lng: pressLng });
        }}
      >
        <Camera
          ref={camera}
          initialViewState={
            bounds
              ? { bounds, padding: { top: 40, right: 40, bottom: 40, left: 40 } }
              : { center: [lng, lat], zoom: follow ? followZoom : zoom }
          }
          trackUserLocation={follow ? 'default' : undefined}
        />
        <GeoJSONSource id="areas" data={areaData}>
          <Layer
            id="areas-relleno"
            type="fill"
            paint={{ 'fill-color': ['get', 'color'], 'fill-opacity': ['get', 'opacity'] }}
          />
          <Layer
            id="areas-borde"
            type="line"
            layout={{ 'line-join': 'round' }}
            paint={{ 'line-color': ['get', 'color'], 'line-width': ['get', 'width'] }}
          />
        </GeoJSONSource>
        <GeoJSONSource id="recorrido" data={trackData}>
          <Layer
            id="recorrido-linea"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': colors.fire, 'line-width': 5 }}
          />
        </GeoJSONSource>
        {areas.map(({ key, center: middle, face }) =>
          face ? (
            <Marker
              key={key}
              id={key}
              lngLat={[middle.lng, middle.lat]}
              onPress={() => onPress?.(middle)}
            >
              <View style={styles.face}>
                <Avatar name={face.name} uri={face.uri} size={faceSize} />
              </View>
            </Marker>
          ) : null,
        )}
        {spots.map(({ key, ...spot }) => (
          <Marker
            key={key}
            id={key}
            lngLat={[spot.center.lng, spot.center.lat]}
            onPress={() => onSpot?.(key)}
          >
            <View accessible accessibilityRole="button" accessibilityLabel={spot.label}>
              <SpotBubble {...spot} />
            </View>
          </Marker>
        ))}
        {showUser ? <UserLocation /> : null}
      </Map>
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  frame: {
    overflow: 'hidden',
    borderRadius: radius.surface,
    backgroundColor: colors.control,
  },
  map: { flex: 1 },
  face: { padding: 2, borderRadius: radius.pill, backgroundColor: colors.surface },
}));
