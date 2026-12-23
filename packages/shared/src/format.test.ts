import {
  formatAgo,
  formatDay,
  formatDuration,
  formatDistance,
  formatKg,
  formatMonth,
  formatNumber,
  formatPastDay,
  formatSetTime,
  initials,
} from './format';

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

describe('formatDistance', () => {
  it('redondea a 100 m y pasa a km', () => {
    expect([40, 640, 949, 960, 1240, 38_400].map(formatDistance)).toEqual([
      '100 m',
      '600 m',
      '900 m',
      '1 km',
      '1,2 km',
      '38 km',
    ]);
  });
});

describe('formatKg', () => {
  it('agrega la unidad', () => {
    expect(formatKg(82.5)).toBe('82,5 kg');
    expect(formatKg(140)).toBe('140 kg');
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

describe('formatDay', () => {
  it('escribe el día como en la cabecera de Forja', () => {
    expect(formatDay(new Date(2026, 10, 27, 23, 59))).toBe('viernes 27 nov');
    expect(formatDay(new Date(2027, 0, 3))).toBe('domingo 3 ene');
  });
});

describe('formatMonth', () => {
  it('abrevia el mes de un día calendario', () => {
    expect(formatMonth('2026-06-15')).toBe('jun');
    expect(formatMonth('2026-11-27')).toBe('nov');
    expect(formatMonth('2027-01-01')).toBe('ene');
  });
});

describe('formatAgo', () => {
  const now = new Date(2026, 10, 27, 1, 0, 0);
  const ago = (ms: number) => formatAgo(new Date(now.getTime() - ms), now);
  const minute = 60_000;
  const hour = 60 * minute;

  it('cuenta minutos y horas durante el primer día', () => {
    expect(ago(0)).toBe('Ahora');
    expect(ago(minute - 1)).toBe('Ahora');
    expect(ago(minute)).toBe('Hace 1 min');
    expect(ago(hour - 1)).toBe('Hace 59 min');
    // Aunque haya sido "ayer": a la 1 de la mañana, las 23 fueron hace 2 horas.
    expect(ago(2 * hour)).toBe('Hace 2 h');
    expect(ago(24 * hour - 1)).toBe('Hace 23 h');
  });

  it('después nombra el día', () => {
    expect(ago(24 * hour)).toBe('Ayer');
    expect(ago(26 * hour)).toBe('Mié 25 nov');
  });

  it('no muestra tiempos negativos si el reloj del teléfono atrasa', () => {
    expect(ago(-5 * minute)).toBe('Ahora');
  });
});

describe('formatPastDay', () => {
  const now = new Date(2026, 10, 27, 0, 5);

  it('nombra hoy y ayer por día calendario, no por horas', () => {
    expect(formatPastDay(new Date(2026, 10, 27, 0, 1), now)).toBe('Hoy');
    expect(formatPastDay(new Date(2026, 10, 26, 23, 59), now)).toBe('Ayer');
    expect(formatPastDay(new Date(2026, 9, 31), new Date(2026, 10, 1))).toBe('Ayer');
  });

  it('escribe la fecha de los demás días, con el año si es otro', () => {
    expect(formatPastDay(new Date(2026, 10, 25, 12), now)).toBe('Mié 25 nov');
    expect(formatPastDay(new Date(2025, 10, 28, 12), now)).toBe('Vie 28 nov 2025');
  });
});

describe('formatSetTime', () => {
  it('cuenta segundos, y minutos con sus segundos si hace falta', () => {
    expect(formatSetTime(45)).toBe('45 s');
    expect(formatSetTime(60)).toBe('1 min');
    expect(formatSetTime(65)).toBe('1:05 min');
    expect(formatSetTime(1800)).toBe('30 min');
    expect(formatSetTime(3930)).toBe('1 h 5 min');
  });
});

describe('formatDuration', () => {
  it('escribe minutos y horas', () => {
    expect(formatDuration(2892)).toBe('48 min');
    expect(formatDuration(3599)).toBe('59 min');
    expect(formatDuration(3600)).toBe('1 h');
    expect(formatDuration(3900)).toBe('1 h 5 min');
    expect(formatDuration(7260)).toBe('2 h 1 min');
  });

  it('un entreno de segundos cuenta como un minuto', () => {
    expect(formatDuration(0)).toBe('1 min');
    expect(formatDuration(45)).toBe('1 min');
  });
});
