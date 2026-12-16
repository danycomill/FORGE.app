import { defaultWorkoutTitle, localDate, localHour } from './dates';

describe('localDate', () => {
  it('usa el día de la zona horaria del usuario', () => {
    const instant = new Date('2026-12-16T02:30:00Z');
    expect(localDate(instant, 'UTC')).toBe('2026-12-16');
    expect(localDate(instant, 'America/Bogota')).toBe('2026-12-15');
    expect(localDate(new Date('2026-12-16T03:30:00Z'), 'America/Argentina/Buenos_Aires')).toBe(
      '2026-12-16',
    );
  });
});

describe('localHour', () => {
  it('va de 0 a 23', () => {
    expect(localHour(new Date('2026-12-16T05:00:00Z'), 'America/Bogota')).toBe(0);
    expect(localHour(new Date('2026-12-16T04:59:00Z'), 'America/Bogota')).toBe(23);
  });
});

describe('defaultWorkoutTitle', () => {
  it.each([
    ['2026-12-16T13:00:00Z', 'Entreno de la mañana'],
    ['2026-12-16T22:00:00Z', 'Entreno de la tarde'],
    ['2026-12-17T03:00:00Z', 'Entreno de la noche'],
    ['2026-12-16T09:59:00Z', 'Entreno de la noche'],
  ])('%s en Bogotá → %s', (iso, title) => {
    expect(defaultWorkoutTitle(new Date(iso), 'America/Bogota')).toBe(title);
  });
});
