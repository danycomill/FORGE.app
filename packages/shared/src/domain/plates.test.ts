import { platesPerSide } from './plates';

describe('platesPerSide', () => {
  it('arma cada lado del más pesado al más liviano', () => {
    expect(platesPerSide(20)).toEqual([]);
    expect(platesPerSide(82.5)).toEqual([25, 5, 1.25]);
    expect(platesPerSide(125)).toEqual([25, 25, 2.5]);
  });

  it('no inventa un peso que no se puede armar', () => {
    expect(platesPerSide(15)).toBeNull();
    expect(platesPerSide(61)).toBeNull();
  });
});
