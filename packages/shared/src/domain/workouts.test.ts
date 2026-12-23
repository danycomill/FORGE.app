import {
  detectRecords,
  estimateOneRepMaxKg,
  mainRecords,
  setVolumeKg,
  workoutVolumeKg,
  type SetValues,
} from './workouts';

const done = (weightKg: number | null, reps: number | null): SetValues => ({
  weightKg,
  reps,
  completed: true,
});
const pending = (weightKg: number | null, reps: number | null): SetValues => ({
  weightKg,
  reps,
  completed: false,
});

describe('estimateOneRepMaxKg (Epley)', () => {
  it.each([
    [100, 5, 116.67],
    [100, 1, 103.33],
    [82.5, 8, 104.5],
    [60, 10, 80],
  ])('%p kg × %p reps → %p', (weightKg, reps, expected) => {
    expect(estimateOneRepMaxKg(weightKg, reps)).toBe(expected);
  });
});

describe('volumen', () => {
  it('es kg × reps de una serie marcada', () => {
    expect(setVolumeKg(done(82.5, 3))).toBe(247.5);
  });

  it('no cuenta series sin marcar ni series sin peso', () => {
    expect(setVolumeKg(pending(100, 5))).toBe(0);
    expect(setVolumeKg(done(null, 12))).toBe(0);
  });

  it('suma el entreno sin error de redondeo', () => {
    const sets = [done(60, 10), done(62.5, 8), pending(62.5, 8), done(null, 10), done(0.1, 3)];
    expect(workoutVolumeKg(sets)).toBe(1100.3);
    expect(workoutVolumeKg([done(0.1, 3), done(0.2, 3)])).toBe(0.9);
  });
});

describe('detectRecords', () => {
  it('la primera marca de un ejercicio es PR; igualarla en el mismo entreno no', () => {
    const result = detectRecords('weight_reps', {}, [done(60, 10), done(60, 10), done(62.5, 8)]);
    expect(result.isPR).toEqual([true, false, true]);
    expect(result.records).toEqual([
      { type: 'max_weight', value: 62.5, previousValue: null, setIndex: 2 },
      { type: 'est_1rm', value: 80, previousValue: null, setIndex: 0 },
    ]);
  });

  it('igualar una marca anterior no es PR (empate)', () => {
    const previous = { max_weight: 100, est_1rm: 116.67 };
    const result = detectRecords('weight_reps', previous, [done(100, 5)]);
    expect(result.isPR).toEqual([false]);
    expect(result.records).toEqual([]);
  });

  it('superar solo el 1RM estimado también es PR', () => {
    const previous = { max_weight: 100, est_1rm: 116.67 };
    const result = detectRecords('weight_reps', previous, [done(95, 8)]);
    expect(result.isPR).toEqual([true]);
    expect(result.records).toEqual([
      { type: 'est_1rm', value: 120.33, previousValue: 116.67, setIndex: 0 },
    ]);
  });

  it('dentro del entreno cada serie se compara con la mejor hasta ese momento', () => {
    const previous = { max_weight: 95, est_1rm: 110 };
    const result = detectRecords('weight_reps', previous, [done(100, 5), done(102.5, 3)]);
    expect(result.isPR).toEqual([true, true]);
    expect(result.records).toEqual([
      { type: 'max_weight', value: 102.5, previousValue: 95, setIndex: 1 },
      { type: 'est_1rm', value: 116.67, previousValue: 110, setIndex: 0 },
    ]);
  });

  it('peso corporal: cuentan las reps máximas, con empate incluido', () => {
    const result = detectRecords('reps', { max_reps: 12 }, [done(null, 12), done(10, 13)]);
    expect(result.isPR).toEqual([false, true]);
    expect(result.records).toEqual([
      { type: 'max_reps', value: 13, previousValue: 12, setIndex: 1 },
    ]);
  });

  it('ignora series sin marcar y series sin datos útiles', () => {
    const result = detectRecords('weight_reps', {}, [pending(200, 1), done(0, 10), done(50, 0)]);
    expect(result.isPR).toEqual([false, false, false]);
    expect(result.records).toEqual([]);
  });

  it('los ejercicios por tiempo no tienen récords', () => {
    const result = detectRecords('time', {}, [done(null, null)]);
    expect(result).toEqual({ isPR: [false], records: [] });
  });
});

describe('mainRecords', () => {
  it('deja uno por ejercicio: el peso máximo antes que el 1RM estimado', () => {
    const bench = { exerciseName: 'Press de banca', type: 'max_weight', value: 102.5 } as const;
    const pullUps = { exerciseName: 'Dominadas', type: 'max_reps', value: 13 } as const;
    const benchOneRepMax = { ...bench, type: 'est_1rm', value: 119.6 } as const;
    expect(mainRecords([benchOneRepMax, pullUps, bench])).toEqual([bench, pullUps]);
    expect(mainRecords([bench, benchOneRepMax])).toEqual([bench]);
  });

  it('muestra el 1RM estimado si es lo único que mejoró', () => {
    const squat = { exerciseName: 'Sentadilla', type: 'est_1rm', value: 150 } as const;
    expect(mainRecords([squat])).toEqual([squat]);
    expect(mainRecords([])).toEqual([]);
  });
});
