import { formatKg, formatNumber, initials, parseDecimal } from './format';

describe('formatNumber', () => {
  it('separa miles con punto', () => {
    expect(formatNumber(8420)).toBe('8.420');
    expect(formatNumber(41902)).toBe('41.902');
    expect(formatNumber(1234567)).toBe('1.234.567');
    expect(formatNumber(999)).toBe('999');
  });

  it('usa coma decimal y no deja ceros sobrantes', () => {
    expect(formatNumber(82.5, 2)).toBe('82,5');
    expect(formatNumber(82, 2)).toBe('82');
    expect(formatNumber(1240.25, 2)).toBe('1.240,25');
  });

  it('redondea a los decimales pedidos', () => {
    expect(formatNumber(8.426, 2)).toBe('8,43');
    expect(formatNumber(2.5)).toBe('3');
  });

  it('respeta el signo y los valores no finitos', () => {
    expect(formatNumber(-1500)).toBe('-1.500');
    expect(formatNumber(-0.001, 2)).toBe('0');
    expect(formatNumber(Number.NaN)).toBe('–');
  });
});

describe('formatKg', () => {
  it('agrega la unidad', () => {
    expect(formatKg(82.5)).toBe('82,5 kg');
    expect(formatKg(140)).toBe('140 kg');
  });
});

describe('parseDecimal', () => {
  it('acepta coma o punto decimal y espacios alrededor', () => {
    expect(parseDecimal('82,5')).toBe(82.5);
    expect(parseDecimal('82.5')).toBe(82.5);
    expect(parseDecimal(' 70 ')).toBe(70);
  });

  it('devuelve null si no es un número simple', () => {
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('-5')).toBeNull();
    expect(parseDecimal('1.500,5')).toBeNull();
    expect(parseDecimal('82,')).toBeNull();
  });
});

describe('initials', () => {
  it('toma hasta dos iniciales en mayúscula', () => {
    expect(initials('Martina Ríos')).toBe('MR');
    expect(initials('daniel contreras millan')).toBe('DC');
    expect(initials('ana.fit')).toBe('A');
    expect(initials('  ')).toBe('');
  });
});
