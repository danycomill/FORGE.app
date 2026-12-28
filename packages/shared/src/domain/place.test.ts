import { placeAfterGymChange } from './place';

const empty = { city: null, country: null };
const palermo = { city: 'Buenos Aires', country: 'Argentina' };
const chapinero = { city: 'Bogotá', country: 'Colombia' };

describe('placeAfterGymChange', () => {
  it('un perfil sin ciudad ni país los toma del gym', () => {
    expect(placeAfterGymChange(empty, null, palermo)).toEqual(palermo);
  });

  it('si venían del gym, cambian con él', () => {
    expect(placeAfterGymChange(palermo, palermo, chapinero)).toEqual(chapinero);
  });

  it('lo que la persona escribió no se toca', () => {
    const laPlata = { city: 'La Plata', country: 'Argentina' };
    expect(placeAfterGymChange(laPlata, palermo, chapinero)).toBeNull();
    expect(placeAfterGymChange(laPlata, null, palermo)).toBeNull();
    expect(placeAfterGymChange({ city: null, country: 'Colombia' }, null, palermo)).toBeNull();
  });

  it('al quedar sin gym se conservan', () => {
    expect(placeAfterGymChange(palermo, palermo, null)).toBeNull();
    expect(placeAfterGymChange(empty, null, null)).toBeNull();
  });
});
