import { addDays, daysBetween, weekStart } from './calendar';
import { evaluateStreak, initialStreak, streakDays, type StreakState } from './streak';

// Semanas de prueba (lunes): 30/11, 07/12 y 14/12 de 2026.
const run = (
  trainedDays: string[],
  today: string,
  options: {
    goal?: number;
    state?: Partial<StreakState>;
    frozen?: string[];
    closedThrough?: string;
  } = {},
) =>
  evaluateStreak({
    state: { ...initialStreak, ...options.state },
    trainedDays,
    frozenDays: options.frozen ?? [],
    weeklyGoal: options.goal ?? 3,
    today,
    ...(options.closedThrough ? { closedThrough: options.closedThrough } : {}),
  });

const week1 = ['2026-11-30', '2026-12-02', '2026-12-04'];

describe('calendario', () => {
  it('la semana empieza el lunes, también para un domingo y al cambiar de año', () => {
    expect(weekStart('2026-12-14')).toBe('2026-12-14');
    expect(weekStart('2026-12-20')).toBe('2026-12-14');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-28', '2027-01-04')).toBe(7);
  });
});

describe('evaluateStreak', () => {
  it('sin entrenos no hay racha', () => {
    const { state, changes } = run([], '2026-12-10');
    expect(state).toEqual(initialStreak);
    expect(changes).toEqual([]);
    expect(streakDays(state)).toBe(0);
  });

  it('el primer entreno arranca en 1 y hoy sin entrenar todavía no suma', () => {
    expect(streakDays(run(['2026-12-07'], '2026-12-07').state)).toBe(1);
    expect(streakDays(run(['2026-12-07'], '2026-12-08').state)).toBe(1);
    expect(streakDays(run(['2026-12-07'], '2026-12-09').state)).toBe(2);
  });

  it('semana cumplida: los días sin entrenar no cortan ni gastan escudos', () => {
    const { state, changes } = run(week1, '2026-12-07');
    expect(streakDays(state)).toBe(7);
    expect(state).toMatchObject({ startedOn: '2026-11-30', shields: 1, longest: 7 });
    expect(changes).toEqual([]);
  });

  it('semana salvada con escudo: gasta uno solo y congela los días sin entrenar', () => {
    // Semana del 07/12: un entreno de 3. El sábado ya no se puede cumplir.
    const { state, changes } = run([...week1, '2026-12-08'], '2026-12-14');
    expect(state).toMatchObject({ startedOn: '2026-11-30', shields: 0 });
    expect(streakDays(state)).toBe(14);
    expect(changes.map((change) => change.date).sort()).toEqual([
      '2026-12-07',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
    expect(changes.every((change) => change.state === 'frozen')).toBe(true);
  });

  it('semana sin escudo: vuelve a 0 el día en que la meta deja de ser posible', () => {
    const trained = [...week1, '2026-12-08'];
    // Martes entrenado; con sábado y domingo por delante llega a 3. Al perder el sábado, no.
    const before = run(trained, '2026-12-12', { state: { shields: 0 } });
    expect(streakDays(before.state)).toBe(12);
    expect(before.changes).toEqual([]);

    const after = run(trained, '2026-12-13', { state: { shields: 0 } });
    expect(after.changes).toEqual([{ date: '2026-12-12', state: 'broken' }]);
    expect(after.state).toMatchObject({ startedOn: null, longest: 12 });
    expect(streakDays(after.state)).toBe(0);
  });

  it('si la racha empieza tarde en la semana, esa semana no se exige', () => {
    // Viernes con meta 4: entran 3 días. La siguiente sí se exige.
    const { state, changes } = run(['2026-12-04'], '2026-12-07', { goal: 4 });
    expect(streakDays(state)).toBe(3);
    expect(changes).toEqual([]);
    const next = run(['2026-12-04'], '2026-12-14', { goal: 4, state: { shields: 0 } });
    expect(next.changes).toEqual([{ date: '2026-12-10', state: 'broken' }]);
  });

  it('después de un corte, el siguiente entreno arranca otra racha', () => {
    const { state } = run([...week1, '2026-12-13'], '2026-12-14', { state: { shields: 0 } });
    expect(state.startedOn).toBe('2026-12-13');
    expect(streakDays(state)).toBe(1);
    expect(state.longest).toBe(11);
  });

  it('evaluar por partes o repetir da lo mismo que evaluar de una vez', () => {
    const trained = [...week1, '2026-12-08', '2026-12-14'];
    const whole = run(trained, '2026-12-16');
    let state: StreakState = initialStreak;
    const frozen: string[] = [];
    for (let today = '2026-11-30'; today <= '2026-12-16'; today = addDays(today, 1)) {
      for (let i = 0; i < 2; i += 1) {
        const known = trained.filter((date) => date <= today);
        const result = run(known, today, { state, frozen });
        state = result.state;
        frozen.push(...result.changes.map((change) => change.date));
      }
    }
    expect(state).toEqual(whole.state);
    expect(frozen.sort()).toEqual(whole.changes.map((change) => change.date).sort());
  });

  it('gana un escudo cada 10 días entrenados, hasta 3', () => {
    const days = Array.from({ length: 40 }, (_, i) => addDays('2026-11-02', i));
    expect(run(days.slice(0, 9), days[8]!).state.shields).toBe(1);
    expect(run(days.slice(0, 10), days[9]!).state.shields).toBe(2);
    expect(run(days, days[39]!).state.shields).toBe(3);
  });

  it('cambio de zona horaria: el día que se repite no cuenta dos veces', () => {
    const first = run(week1, '2026-12-05').state;
    expect(first.evaluatedOn).toBe('2026-12-04');
    // Viaja al oeste y vuelve a ser 04/12: nada cambia.
    expect(run(week1, '2026-12-04', { state: first }).state).toEqual(first);
  });

  it('cambio de zona horaria: entrenar en el día repetido arranca la racha', () => {
    const broken = { startedOn: null, evaluatedOn: '2026-12-12', shields: 0, longest: 12 };
    const { state } = run([...week1, '2026-12-12'], '2026-12-12', { state: broken });
    expect(state.startedOn).toBe('2026-12-12');
    expect(streakDays(state)).toBe(1);
  });

  it('un entreno en curso desde ayer deja ese día abierto', () => {
    const options = { state: { shields: 0 }, closedThrough: '2026-12-11' };
    const held = run([...week1, '2026-12-08'], '2026-12-13', options);
    expect(held.changes).toEqual([]);
    expect(held.state.evaluatedOn).toBe('2026-12-11');
    const done = run([...week1, '2026-12-08', '2026-12-12'], '2026-12-13', { state: held.state });
    expect(streakDays(done.state)).toBe(13);
  });
});
