import { weekNumber } from './calendar';

describe('weekNumber', () => {
  it.each([
    ['2026-11-18', 47],
    // De lunes a domingo es la misma semana.
    ['2026-11-16', 47],
    ['2026-11-22', 47],
    // El 1 de enero puede ser de la última semana del año anterior, y el 31 de diciembre, de la 1.
    ['2026-01-01', 1],
    ['2026-12-28', 53],
    ['2027-01-03', 53],
    ['2027-01-04', 1],
    ['2024-12-31', 1],
  ])('%s → semana %s', (date, week) => {
    expect(weekNumber(date)).toBe(week);
  });
});
