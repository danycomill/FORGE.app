import { distanceM } from './geo';
import {
  areaM2,
  cleanTrack,
  formatPace,
  heatHalfLifeMs,
  isInTerritory,
  privacyRadiusM,
  runLeague,
  runZones,
  shareableTrack,
  territories,
  trackDistanceM,
  trackLines,
  zoneAt,
  zoneCenter,
  zoneHeat,
  type TrackPoint,
} from './territory';

const origin = { lat: -34.58, lng: -58.42 };
const perLat = 111_195;
const perLng = perLat * Math.cos((origin.lat * Math.PI) / 180);

/** Recorre los puntos, en metros desde el origen, a una velocidad fija y con un punto cada 3 s. */
function run(corners: [number, number][], kmh = 10, leg = 0, startAt = 0): TrackPoint[] {
  const track: TrackPoint[] = [];
  let at = startAt;
  const step = (kmh / 3.6) * 3;
  corners.slice(1).forEach((to, i) => {
    const from = corners[i]!;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    for (let done = 0; done < length; done += step) {
      const x = from[0] + ((to[0] - from[0]) * done) / length;
      const y = from[1] + ((to[1] - from[1]) * done) / length;
      track.push({ lat: origin.lat + y / perLat, lng: origin.lng + x / perLng, at, leg });
      at += 3000;
    }
  });
  return track;
}

describe('grilla', () => {
  it('cada celda contiene su centro y mide unos 700 m² en Buenos Aires', () => {
    const zone = zoneAt(origin);
    expect(zoneAt(zoneCenter(zone))).toBe(zone);
    expect(distanceM(origin, zoneCenter(zone))).toBeLessThan(18);
    expect(areaM2([zone])).toBeGreaterThan(690);
    expect(areaM2([zone])).toBeLessThan(720);
  });

  it('no deja huecos ni ids raros cerca del cero', () => {
    for (let i = -40; i < 40; i += 1) {
      const zone = zoneAt({ lat: i * 0.00013, lng: i * -0.00023 });
      expect(zone).toMatch(/^(0|-?[1-9]\d*)_(0|-?[1-9]\d*)$/);
      expect(zoneAt(zoneCenter(zone))).toBe(zone);
    }
  });
});

describe('recorrido', () => {
  it('estar quieto no suma distancia y una pausa tampoco', () => {
    const still = Array.from({ length: 50 }, (_, i) => ({
      lat: origin.lat + (i % 2) * 0.00003,
      lng: origin.lng,
      at: i * 3000,
      leg: 0,
    }));
    expect(trackDistanceM(cleanTrack(still))).toBe(0);

    const before = run([[0, 0], [500, 0]]); // prettier-ignore
    const after = run([[2000, 0], [2500, 0]], 10, 1, 9_000_000); // prettier-ignore
    const total = trackDistanceM(cleanTrack([...before, ...after]));
    expect(total).toBeGreaterThan(960);
    expect(total).toBeLessThan(1001);
    expect(trackLines(cleanTrack([...before, ...after]))).toHaveLength(2);
  });

  it('ir y volver por la misma calle no gana nada, y la imagen sale recortada', () => {
    const track = cleanTrack(run([[0, 0], [2000, 0], [2000, 15], [0, 15]])); // prettier-ignore
    expect(runZones(track)).toEqual([]);
    const shared = shareableTrack(track);
    expect(shared.length).toBeGreaterThan(50);
    for (const point of shared) {
      expect(distanceM(point, track[0]!)).toBeGreaterThanOrEqual(privacyRadiusM);
    }
  });

  const square = (side: number): [number, number][] => [
    [0, 0],
    [side, 0],
    [side, side],
    [0, side],
    [0, 10],
  ];

  it('cerrar una vuelta gana lo de adentro, y ni una manzana ni 12 km cuentan', () => {
    const zones = runZones(cleanTrack(run(square(800))));
    expect(areaM2(zones)).toBeGreaterThan(0.6e6);
    expect(areaM2(zones)).toBeLessThan(0.66e6);
    expect(zones).toContain(
      zoneAt({ lat: origin.lat + 400 / perLat, lng: origin.lng + 400 / perLng }),
    );
    expect(runZones(cleanTrack(run(square(110))))).toEqual([]);
    expect(runZones(cleanTrack(run(square(3000))))).toEqual([]);
  });

  it('sin cerrar, con una pausa en el medio o en auto no gana nada', () => {
    const open = square(800).slice(0, 4);
    expect(runZones(cleanTrack(run(open)))).toEqual([]);
    expect(runZones(cleanTrack(run(square(800), 50)))).toEqual([]);
    const half = run(open);
    const rest = run([[0, 800], [0, 10]], 10, 1, half.at(-1)!.at + 60_000); // prettier-ignore
    expect(runZones(cleanTrack([...half, ...rest]))).toEqual([]);
  });
});

describe('áreas', () => {
  const block = (width: number, height: number, skip: string[] = []) =>
    Array.from({ length: width * height }, (_, i) => {
      const r = Math.floor(i / width);
      return `${(i % width) - Math.floor(r / 2)}_${r}`;
    }).filter((zone) => !skip.includes(zone));

  it('une las celdas vecinas en un solo contorno y separa lo que no se toca', () => {
    const near = block(10, 10);
    const found = territories([...near, '500_500']);
    expect(found.map(({ zones }) => zones.length)).toEqual([100, 1]);
    const [area] = found;
    expect(area!.rings).toHaveLength(1);
    expect(area!.rings[0]![0]).toEqual(area!.rings[0]!.at(-1));
    for (const { rings, center } of found) expect(isInTerritory(center, rings)).toBe(true);
    expect(area!.rings[0]!.length).toBeLessThan(80);
    expect(isInTerritory(zoneCenter('400_400'), area!.rings)).toBe(false);
  });

  it('lo que te robaron en el medio queda como un hueco', () => {
    const hole = ['2_4', '3_4', '2_5', '3_5', '2_6'];
    const [area, ...rest] = territories(block(10, 10, hole));
    expect(rest).toEqual([]);
    expect(area!.rings).toHaveLength(2);
    expect(isInTerritory(zoneCenter('2_5'), area!.rings)).toBe(false);
    expect(isInTerritory(zoneCenter('6_5'), area!.rings)).toBe(true);
    expect(isInTerritory(area!.center, area!.rings)).toBe(true);
  });
});

describe('grados y ligas', () => {
  it('bajan a la mitad cada 7 días y el blindaje los frena', () => {
    expect(zoneHeat(200, 0, heatHalfLifeMs)).toBe(100);
    expect(zoneHeat(200, 1000, 0)).toBe(200);
  });

  it.each([
    [0, 'spark'],
    [9_999, 'spark'],
    [10_000, 'flame'],
    [25_000, 'flame'],
    [25_001, 'furnace'],
  ] as const)('%i m es la liga %s', (meters, league) => {
    expect(runLeague(meters)).toBe(league);
  });

  it('muestra el ritmo', () => {
    expect(formatPace(2000, 11 * 60 + 4)).toBe('5:32');
    expect(formatPace(10, 60)).toBeNull();
  });
});
