import { boundingBox, byDistance, checkinGym, distanceM } from './geo';

const gym = { id: 'a', lat: -34.5601, lng: -58.4563 };
/** Un punto a tantos metros al norte: un grado de latitud son 111.195 m. */
const north = (metres: number) => ({ lat: gym.lat + metres / 111_195, lng: gym.lng });

describe('distanceM', () => {
  it('mide distancias conocidas', () => {
    expect(distanceM(gym, gym)).toBe(0);
    expect(distanceM(gym, north(50))).toBeCloseTo(50, 0);
    // Obelisco de Buenos Aires a la Plaza Mayor de Madrid: unos 10.040 km.
    const km = distanceM({ lat: -34.6037, lng: -58.3816 }, { lat: 40.4155, lng: -3.7074 }) / 1000;
    expect(km).toBeGreaterThan(9_950);
    expect(km).toBeLessThan(10_120);
  });

  it('cruza el meridiano 180 por el lado corto', () => {
    expect(distanceM({ lat: 0, lng: 179.999 }, { lat: 0, lng: -179.999 })).toBeLessThan(300);
  });
});

describe('checkinGym', () => {
  const near = { id: 'b', ...north(40) };

  it('elige el más cercano dentro del radio', () => {
    expect(checkinGym(north(50), [gym, near], null, 150)).toMatchObject({ id: 'b', distanceM: 10 });
    expect(checkinGym(north(400), [gym], null, 150)).toBeNull();
    expect(checkinGym(gym, [], null, 150)).toBeNull();
  });

  it('prefiere tu gym si también está dentro del radio', () => {
    expect(checkinGym(north(50), [gym, near], 'a', 150)).toMatchObject({ id: 'a', distanceM: 50 });
    expect(checkinGym(north(180), [gym, near], 'a', 150)).toMatchObject({ id: 'b' });
  });
});

it('byDistance ordena sin tocar la lista original', () => {
  const places = [north(300), north(100)];
  expect(byDistance(gym, places).map((place) => place.distanceM)).toEqual([100, 300]);
  expect(places[0]).toEqual(north(300));
});

it('boundingBox contiene el círculo', () => {
  const box = boundingBox(gym, 150);
  expect(north(149).lat).toBeLessThan(box.maxLat);
  expect(north(200).lat).toBeGreaterThan(box.maxLat);
  expect(distanceM(gym, { lat: gym.lat, lng: box.maxLng })).toBeCloseTo(150, 0);
  expect(boundingBox({ lat: 90, lng: 0 }, 150).maxLng).toBeLessThanOrEqual(180);
});
