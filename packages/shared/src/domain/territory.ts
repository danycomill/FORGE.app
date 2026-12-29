import type { Coordinates } from '../contracts/common';
import { distanceM } from './geo';

/**
 * Territorio (docs/17-corredores.md §3): cerrar una vuelta corriendo hace tuyo lo que queda adentro.
 *
 * Por dentro el mapa se divide en celdas chicas, de unos 33 m, que nunca se dibujan: permiten robar
 * un pedazo del territorio de otro, enfriarlo y medirlo. Lo que se ve son las áreas de `territories`.
 */

/** Lo que suma cada vuelta que encierra una celda. */
export const loopHeat = 100;
export const maxZoneHeat = 300;
/** Por debajo de esto la zona queda libre. */
export const minZoneHeat = 10;
export const heatHalfLifeMs = 7 * 24 * 60 * 60 * 1000;
/** Lo que un entreno verificado en tu gym frena el enfriamiento de tus zonas. */
export const shieldMs = 48 * 60 * 60 * 1000;
/** Más rápido que esto es una bici o un auto: no conquista. */
export const maxRunSpeedKmh = 25;
/** Lo más que manda una carrera: dos vueltas de 10 km, redondas, en Buenos Aires. */
export const maxRunZones = 25_000;
/** Lo que se recorta de la imagen que se publica, alrededor de donde empieza y termina. */
export const privacyRadiusM = 300;
/** Cuánto hay que correr para que el día cuente en la racha. */
export const runDayMinDurationSec = 10 * 60;

// ─── La grilla ──────────────────────────────────────────────────────────────────

/**
 * Hexágonos fijos sobre el mapa. Se calculan acá en vez de usar H3, que pesa 7 MB y no asegura andar
 * en el motor de JavaScript del teléfono. Miden 40 m de punta a punta en el ecuador y 33 m en Buenos
 * Aires: el mapa estira todo al alejarse del ecuador.
 */
const zoneRadius = 20;
const earthRadius = 6_378_137;
const sqrt3 = Math.sqrt(3);

const project = ({ lat, lng }: Coordinates) => ({
  x: (earthRadius * lng * Math.PI) / 180,
  y: earthRadius * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)),
});

const unproject = (x: number, y: number): Coordinates => ({
  lat: ((2 * Math.atan(Math.exp(y / earthRadius)) - Math.PI / 2) * 180) / Math.PI,
  lng: ((x / earthRadius) * 180) / Math.PI,
});

/** El id de la zona de un punto: `"q_r"`, su columna y su fila. */
export function zoneAt(point: Coordinates): string {
  const { x, y } = project(point);
  const q = ((sqrt3 / 3) * x - y / 3) / zoneRadius;
  const r = ((2 / 3) * y) / zoneRadius;
  // Redondeo a la celda más cercana: se corrige la coordenada que más se movió.
  let roundQ = Math.round(q);
  let roundR = Math.round(r);
  const roundS = Math.round(-q - r);
  const [dq, dr, ds] = [Math.abs(roundQ - q), Math.abs(roundR - r), Math.abs(roundS + q + r)];
  if (dq > dr && dq > ds) roundQ = -roundR - roundS;
  else if (dr > ds) roundR = -roundQ - roundS;
  // `+ 0` evita el "-0".
  return `${roundQ + 0}_${roundR + 0}`;
}

function planarCenter(zone: string): { x: number; y: number } {
  const [q = 0, r = 0] = zone.split('_').map(Number);
  return { x: zoneRadius * sqrt3 * (q + r / 2), y: zoneRadius * 1.5 * r };
}

export function zoneCenter(zone: string): Coordinates {
  const { x, y } = planarCenter(zone);
  return unproject(x, y);
}

/** Los metros cuadrados de una celda en el ecuador; en otra latitud, por `cos²(lat)`. */
export const equatorZoneM2 = 1.5 * sqrt3 * zoneRadius ** 2;

export const zoneAreaM2 = (zone: string): number =>
  equatorZoneM2 * Math.cos((zoneCenter(zone).lat * Math.PI) / 180) ** 2;

export const areaM2 = (zones: readonly string[]): number =>
  zones.reduce((total, zone) => total + zoneAreaM2(zone), 0);

// ─── El recorrido ───────────────────────────────────────────────────────────────

/** Un punto del GPS. Se queda en el teléfono. */
export type TrackPoint = Coordinates & {
  /** En milisegundos. */
  at: number;
  /** Sube con cada pausa: entre un tramo y otro no se mide ni se conquista. */
  leg: number;
};

/** Menos que esto es ruido del GPS estando quieto. */
const minStepM = 8;
/** Un salto así es el GPS que volvió después de perderse. */
const maxGapM = 250;
/** La velocidad se mide sobre este tiempo, para que un salto del GPS no la dispare. */
const speedWindowMs = 20_000;

/** Saca los puntos repetidos y el temblor de estar quieto. */
export function cleanTrack(points: readonly TrackPoint[]): TrackPoint[] {
  const track: TrackPoint[] = [];
  for (const point of points) {
    const last = track.at(-1);
    if (last && last.leg === point.leg) {
      if (point.at <= last.at || distanceM(last, point) < minStepM) continue;
    }
    track.push(point);
  }
  return track;
}

/** Los metros de un recorrido ya limpio. */
export function trackDistanceM(track: readonly TrackPoint[]): number {
  let total = 0;
  for (let i = 1; i < track.length; i += 1) {
    const [from, to] = [track[i - 1]!, track[i]!];
    if (from.leg === to.leg) total += distanceM(from, to);
  }
  return total;
}

/** Si cada tramo, del punto anterior a este, va a la velocidad de alguien corriendo. */
function runningSteps(track: readonly TrackPoint[]): boolean[] {
  const along: number[] = [0];
  for (let i = 1; i < track.length; i += 1) {
    const [from, to] = [track[i - 1]!, track[i]!];
    along.push(along[i - 1]! + (from.leg === to.leg ? distanceM(from, to) : 0));
  }
  let start = 0;
  return track.map((point, i) => {
    if (i === 0 || track[i - 1]!.leg !== point.leg) {
      start = i;
      return false;
    }
    while (start < i - 1 && point.at - track[start + 1]!.at >= speedWindowMs) start += 1;
    const seconds = (point.at - track[start]!.at) / 1000;
    const kmh = ((along[i]! - along[start]!) / seconds) * 3.6;
    return kmh <= maxRunSpeedKmh && along[i]! - along[i - 1]! <= maxGapM;
  });
}

/** Una vuelta más corta señala una sola manzana: diría dónde vive quien sale de su casa. */
export const loopMinM = 1000;
export const loopMaxM = 10_000;
/** A esta distancia de un punto anterior, la vuelta está cerrada. */
const loopCloseM = 50;
/** Ir y volver por la misma calle no encierra nada: el área tiene que ser real para su largo. */
const minRoundness = 0.01;

/** Las vueltas del recorrido que se cierran, de 1 a 10 km. */
function loops(track: readonly TrackPoint[], running: readonly boolean[]): TrackPoint[][] {
  const found: TrackPoint[][] = [];
  const along: number[] = [0];
  for (let i = 1; i < track.length; i += 1) {
    along.push(along[i - 1]! + distanceM(track[i - 1]!, track[i]!));
  }
  let from = 0;
  for (let end = 1; end < track.length; end += 1) {
    // Una pausa o un tramo en auto cortan la vuelta.
    if (!running[end]) {
      from = end;
      continue;
    }
    while (along[end]! - along[from]! > loopMaxM) from += 1;
    for (let start = from; along[end]! - along[start]! >= loopMinM; start += 1) {
      const [a, b] = [track[start]!, track[end]!];
      // Barato primero: 0,001° son más de 100 m.
      if (Math.abs(a.lat - b.lat) > 0.001 || distanceM(a, b) > loopCloseM) continue;
      const loop = track.slice(start, end + 1);
      if (flatAreaM2(loop) < minRoundness * (along[end]! - along[start]!) ** 2) continue;
      found.push(loop);
      from = end;
      break;
    }
  }
  return found;
}

/** El área que encierra, en metros cuadrados. */
function flatAreaM2(loop: readonly TrackPoint[]): number {
  const points = loop.map(project);
  let twice = 0;
  points.forEach((point, i) => {
    const next = points[(i + 1) % points.length]!;
    twice += point.x * next.y - next.x * point.y;
  });
  return (Math.abs(twice) / 2) * Math.cos((loop[0]!.lat * Math.PI) / 180) ** 2;
}

function isInside(point: { x: number; y: number }, polygon: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [a, b] = [polygon[i]!, polygon[j]!];
    if (a.y > point.y === b.y > point.y) continue;
    if (point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Las celdas que quedan adentro de una vuelta. */
function zonesInside(loop: readonly TrackPoint[]): string[] {
  const polygon = loop.map(project);
  const xs = polygon.map(({ x }) => x);
  const ys = polygon.map(({ y }) => y);
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
  const rowHeight = zoneRadius * 1.5;
  const zones: string[] = [];
  for (let r = Math.floor(Math.min(...ys) / rowHeight); r * rowHeight <= Math.max(...ys); r += 1) {
    const first = Math.floor(minX / (zoneRadius * sqrt3) - r / 2);
    for (let q = first; ; q += 1) {
      const zone = `${q + 0}_${r + 0}`;
      const center = planarCenter(zone);
      if (center.x > maxX) break;
      if (isInside(center, polygon)) zones.push(zone);
    }
  }
  return zones;
}

/**
 * Lo que conquista una carrera: las celdas que quedan adentro de sus vueltas. Es lo único del
 * recorrido que sale del teléfono, sin orden, sin hora y sin decir dónde empezó (docs/17 §6).
 */
export function runZones(track: readonly TrackPoint[]): string[] {
  const zones = new Set(loops(track, runningSteps(track)).flatMap(zonesInside));
  return [...zones].slice(0, maxRunZones);
}

/** El recorrido para compartir como imagen: sin los primeros ni los últimos 300 m. */
export function shareableTrack(track: readonly TrackPoint[]): TrackPoint[] {
  const [first, last] = [track[0], track.at(-1)];
  if (!first || !last) return [];
  return track.filter(
    (point) =>
      distanceM(point, first) >= privacyRadiusM && distanceM(point, last) >= privacyRadiusM,
  );
}

// ─── Las áreas ──────────────────────────────────────────────────────────────────

/** `[lng, lat]`, como lo piden los mapas. */
export type LngLat = [number, number];

export type Territory = {
  /** El contorno y, después, los huecos. */
  rings: LngLat[][];
  /** Un punto que está adentro, para poner la cara del dueño. */
  center: Coordinates;
  zones: string[];
};

/** Las 6 vecinas, en el orden de los lados: el lado `i` va de la punta `i` a la siguiente. */
const neighbors = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] as const; // prettier-ignore
/** Las 6 puntas desde el centro, en medios anchos y medios radios: así son números enteros. */
const corners = [[1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1], [0, -2]] as const; // prettier-ignore

type Flat = { x: number; y: number };

/**
 * Une las celdas de una persona en áreas con el borde suave. Dos áreas vecinas suavizan casi igual
 * el borde que comparten, así no dejan un hueco a la vista.
 */
export function territories(zones: Iterable<string>): Territory[] {
  const pending = new Set(zones);
  const found: Territory[] = [];
  for (const first of pending) {
    pending.delete(first);
    const group = [first];
    // Crece mientras se recorre: suma las vecinas de cada celda.
    for (const zone of group) {
      const [q = 0, r = 0] = zone.split('_').map(Number);
      for (const [dq, dr] of neighbors) {
        const next = `${q + dq}_${r + dr}`;
        if (pending.delete(next)) group.push(next);
      }
    }
    found.push({ rings: outline(group), center: middle(group), zones: group });
  }
  return found.sort((a, b) => b.zones.length - a.zones.length);
}

function outline(zones: readonly string[]): LngLat[][] {
  const inside = new Set(zones);
  // Cada punta del borde tiene un solo lado que sale de ella: en cada punta se juntan tres celdas.
  const next = new Map<string, string>();
  for (const zone of zones) {
    const [q = 0, r = 0] = zone.split('_').map(Number);
    neighbors.forEach(([dq, dr], i) => {
      if (inside.has(`${q + dq}_${r + dr}`)) return;
      const corner = (index: number) => {
        const [x, y] = corners[index % 6]!;
        return `${2 * q + r + x},${3 * r + y}`;
      };
      next.set(corner(i), corner(i + 1));
    });
  }
  const rings: Flat[][] = [];
  for (const start of next.keys()) {
    const ring: Flat[] = [];
    for (let at: string | undefined = start; at && next.has(at);) {
      const [x = 0, y = 0] = at.split(',').map(Number);
      ring.push({ x: (x * sqrt3 * zoneRadius) / 2, y: (y * zoneRadius) / 2 });
      const following: string | undefined = next.get(at);
      next.delete(at);
      at = following;
    }
    rings.push(ring);
  }
  // Las celdas se recorren al revés del reloj: el contorno da un área positiva y los huecos, negativa.
  return rings
    .sort((a, b) => signedArea(b) - signedArea(a))
    .map((ring) => {
      const smooth = simplify(soften(ring)).map(({ x, y }): LngLat => {
        const { lat, lng } = unproject(x, y);
        // Un metro de precisión.
        return [Math.round(lng * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5];
      });
      return [...smooth, smooth[0]!];
    });
}

const signedArea = (ring: readonly Flat[]): number =>
  ring.reduce((total, point, i) => {
    const following = ring[(i + 1) % ring.length]!;
    return total + point.x * following.y - following.x * point.y;
  }, 0) / 2;

const softenPasses = 4;

/** Cada punta se acerca al promedio de sus vecinas: el diente de las celdas desaparece. */
function soften(ring: Flat[]): Flat[] {
  let points = ring;
  for (let pass = 0; pass < softenPasses; pass += 1) {
    const from = points;
    points = from.map(({ x, y }, i) => {
      const a = from[(i + from.length - 1) % from.length]!;
      const b = from[(i + 1) % from.length]!;
      return { x: (a.x + 2 * x + b.x) / 4, y: (a.y + 2 * y + b.y) / 4 };
    });
  }
  return points;
}

/** Saca los puntos que casi no se apartan de la línea entre sus vecinos. */
function simplify(ring: Flat[]): Flat[] {
  const kept: Flat[] = [];
  ring.forEach((point, i) => {
    const a = kept.at(-1) ?? ring.at(-1)!;
    const b = ring[(i + 1) % ring.length]!;
    const base = Math.hypot(b.x - a.x, b.y - a.y);
    const cross = Math.abs((b.x - a.x) * (a.y - point.y) - (a.x - point.x) * (b.y - a.y));
    if (base === 0 || cross / base > 2) kept.push(point);
  });
  return kept.length >= 3 ? kept : ring;
}

/** La celda más cercana al promedio: el promedio solo puede caer afuera de un área en forma de C. */
function middle(zones: readonly string[]): Coordinates {
  const centers = zones.map(planarCenter);
  const x = centers.reduce((total, center) => total + center.x, 0) / centers.length;
  const y = centers.reduce((total, center) => total + center.y, 0) / centers.length;
  const distances = centers.map((center) => Math.hypot(center.x - x, center.y - y));
  return zoneCenter(zones[distances.indexOf(Math.min(...distances))]!);
}

/** Si un punto está adentro de un área, sin contar los huecos. */
export function isInTerritory(
  { lat, lng }: Coordinates,
  rings: readonly (readonly LngLat[])[],
): boolean {
  const flat = (ring: readonly LngLat[]) => ring.map(([x, y]) => ({ x, y }));
  return rings.filter((ring) => isInside({ x: lng, y: lat }, flat(ring))).length % 2 === 1;
}

// ─── Grados ─────────────────────────────────────────────────────────────────────

/** Los grados que quedan. Con blindaje, `heatAt` está en el futuro y todavía no se enfría. */
export function zoneHeat(heat: number, heatAt: number, now: number): number {
  return heat * 0.5 ** (Math.max(0, now - heatAt) / heatHalfLifeMs);
}

// ─── Ligas ──────────────────────────────────────────────────────────────────────

export const runLeagues = ['spark', 'flame', 'furnace'] as const;
export type RunLeague = (typeof runLeagues)[number];

/** La liga de una persona, por los kilómetros que corrió la semana pasada. */
export function runLeague(lastWeekM: number): RunLeague {
  if (lastWeekM < 10_000) return 'spark';
  return lastWeekM <= 25_000 ? 'flame' : 'furnace';
}

/** Con menos corredores en la semana, un gym todavía no compite. */
export const gymWarMinRunners = 3;

/** "5:32": minutos por kilómetro. `null` con menos de 50 m. */
export function formatPace(meters: number, seconds: number): string | null {
  if (meters < 50) return null;
  const perKm = Math.round(seconds / (meters / 1000));
  if (perKm >= 60 * 60) return null;
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, '0')}`;
}

/** El recorrido en líneas para dibujar: se corta en las pausas y donde faltan puntos. */
export function trackLines(track: readonly TrackPoint[]): TrackPoint[][] {
  const lines: TrackPoint[][] = [];
  for (const point of track) {
    const line = lines.at(-1);
    const last = line?.at(-1);
    if (line && last && last.leg === point.leg && distanceM(last, point) <= maxGapM) {
      line.push(point);
    } else {
      lines.push([point]);
    }
  }
  return lines.filter((line) => line.length > 1);
}
