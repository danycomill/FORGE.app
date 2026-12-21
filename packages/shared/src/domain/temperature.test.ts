import { computeTemperature, levelProgress } from './temperature';

const at = (volumeKg: number) =>
  computeTemperature({ streakDays: 0, volumeKg, verifiedSessions: 0 });

describe('computeTemperature', () => {
  it('coincide con un caso calculado a mano', () => {
    // 10 × 47 + 71.000 ÷ 100 + 20 × 3 = 1.240. Por día: (70 + 710 + 60) ÷ 7 = 120. Faltan 260.
    expect(computeTemperature({ streakDays: 47, volumeKg: 71_000, verifiedSessions: 3 })).toEqual({
      temperature: 1240,
      level: 'steel',
      heat: 'molten',
      nextLevel: 'titanium',
      daysToNextLevel: 3,
    });
  });

  it('cambia de nivel justo en el límite', () => {
    expect(at(49_900).level).toBe('iron');
    expect(at(50_000)).toMatchObject({ level: 'steel', heat: 'cold' });
    expect(at(149_900).level).toBe('steel');
    expect(at(150_000).level).toBe('titanium');
    expect(at(300_000)).toMatchObject({
      level: 'obsidian',
      heat: 'cold',
      nextLevel: null,
      daysToNextLevel: null,
    });
    expect(at(400_000).heat).toBe('molten');
  });

  it('sin actividad no estima cuánto falta', () => {
    expect(at(0)).toEqual({
      temperature: 0,
      level: 'iron',
      heat: 'cold',
      nextLevel: 'steel',
      daysToNextLevel: null,
    });
  });
});

describe('levelProgress', () => {
  it('va de 0 al entrar al nivel a 1 al llegar al siguiente', () => {
    expect(levelProgress(0, 'iron')).toBe(0);
    expect(levelProgress(1240, 'steel')).toBe(0.74);
    expect(levelProgress(1500, 'titanium')).toBe(0);
  });

  it('en Obsidiana se llena con el ancho de Titanio y no pasa de 1', () => {
    expect(levelProgress(3750, 'obsidian')).toBe(0.5);
    expect(levelProgress(9000, 'obsidian')).toBe(1);
  });
});
