import type { CalendarDay } from '../contracts/stats';
import { addDays } from './calendar';
import { heatLevels, trainingPace, workoutsInYear, yearHeatmap, weeklyVolumes } from './heatmap';

const day = (
  date: string,
  volumeKg: number,
  state: CalendarDay['state'] = 'trained',
  sessions = 1,
) => ({ date, state, volumeKg, sessions }) satisfies CalendarDay;

describe('heatLevels', () => {
  it('reparte los días entrenados en cuartos del mayor volumen', () => {
    const levels = heatLevels([
      day('2026-12-01', 1000),
      day('2026-12-02', 751),
      day('2026-12-03', 750),
      day('2026-12-04', 500),
      day('2026-12-05', 251),
      day('2026-12-06', 250),
      day('2026-12-07', 1),
    ]);
    expect([...levels.values()]).toEqual([4, 4, 3, 2, 2, 1, 1]);
  });

  it('un día entrenado sin volumen es 1 y uno sin entrenar no tiene nivel', () => {
    const levels = heatLevels([
      day('2026-12-01', 0),
      day('2026-12-02', 900, 'rest'),
      day('2026-12-03', 0, 'frozen', 0),
    ]);
    expect(levels.get('2026-12-01')).toBe(1);
    expect(levels.has('2026-12-02')).toBe(false);
    expect(levels.has('2026-12-03')).toBe(false);
  });
});

describe('yearHeatmap', () => {
  it('termina en la semana de hoy, con los días que no llegaron en 0', () => {
    // Miércoles 16 de diciembre de 2026.
    const grid = yearHeatmap([day('2026-12-07', 100), day('2026-12-16', 50)], '2026-12-16', 2);
    expect(grid.from).toBe('2026-12-07');
    expect(grid.to).toBe('2026-12-16');
    expect(grid.weeks).toEqual([
      [4, 0, 0, 0, 0, 0, 0],
      [0, 0, 2, 0, 0, 0, 0],
    ]);
  });

  it('con 24 semanas, el 27 de noviembre arranca a mitad de junio', () => {
    const grid = yearHeatmap([], '2026-11-27', 24);
    expect(grid.weeks).toHaveLength(24);
    expect(grid.from).toBe('2026-06-15');
  });
});

describe('workoutsInYear', () => {
  it('suma los entrenos del año de hoy, también los cortos', () => {
    const calendar = [
      day('2025-12-31', 1000, 'trained', 2),
      day('2026-01-01', 1000, 'trained', 2),
      day('2026-06-10', 300, 'rest', 1),
      day('2026-12-16', 0, 'frozen', 0),
    ];
    expect(workoutsInYear(calendar, '2026-12-16')).toBe(3);
  });
});

describe('weeklyVolumes', () => {
  it('junta los días de cada semana y deja en cero las que no tienen nada', () => {
    const day = (date: string, volumeKg: number) =>
      ({ date, state: 'trained', volumeKg, sessions: 1 }) as const;
    // 2026-12-28 es lunes.
    const weeks = weeklyVolumes(
      [day('2026-12-14', 500), day('2026-12-20', 100), day('2026-12-28', 300)],
      '2026-12-29',
      3,
    );
    expect(weeks.map(({ from, volumeKg, sessions }) => [from, volumeKg, sessions])).toEqual([
      ['2026-12-14', 600, 2],
      ['2026-12-21', 0, 0],
      ['2026-12-28', 300, 1],
    ]);
  });
});

describe('trainingPace', () => {
  const every = (days: number, volumeKg: (ago: number) => number) =>
    Array.from({ length: days }, (_, ago) => ({
      date: addDays('2026-07-31', -ago),
      state: 'trained' as const,
      volumeKg: volumeKg(ago),
      sessions: 1,
    }));

  it('suma los 7 días que terminan en cada fecha', () => {
    const { points } = trainingPace(
      every(3, () => 100),
      '2026-07-31',
      5,
    );
    expect(points.map(({ loadKg }) => loadKg)).toEqual([0, 0, 100, 200, 300]);
    expect(points.at(-1)).toMatchObject({ date: '2026-07-31', trained: true });
  });

  it('sin cuatro semanas de historia no compara', () => {
    expect(
      trainingPace(
        every(20, () => 100),
        '2026-07-31',
        30,
      ),
    ).toMatchObject({
      usual: null,
      state: null,
    });
    expect(trainingPace([], '2026-07-31', 30).state).toBeNull();
  });

  it('dice si vas por debajo, dentro o por encima de lo habitual', () => {
    const at = (volumeKg: (ago: number) => number) =>
      trainingPace(every(90, volumeKg), '2026-07-31', 30).state;
    expect(at(() => 100)).toBe('within');
    expect(at((ago) => (ago < 7 ? 10 : 100))).toBe('below');
    expect(at((ago) => (ago < 7 ? 300 : 100))).toBe('above');
  });
});
