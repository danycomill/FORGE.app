import { muscleSets } from './muscles';

const exercises = [
  { id: 'press', muscleGroup: 'chest' },
  { id: 'burpee', muscleGroup: 'full_body' },
  { id: 'bici', muscleGroup: 'cardio' },
] as const;

describe('muscleSets', () => {
  it('cuenta las series de cada músculo entre varios entrenos', () => {
    const work = { exercises, sets: [{ exerciseId: 'press' }, { exerciseId: 'press' }] };
    expect(muscleSets([work, work])).toEqual({ chest: 4 });
  });

  it('cuerpo completo suma en todos y cardio en ninguno', () => {
    const sets = muscleSets([
      { exercises, sets: [{ exerciseId: 'burpee' }, { exerciseId: 'bici' }] },
    ]);
    expect(Object.values(sets)).toEqual(Array(11).fill(1));
  });

  it('ignora una serie de un ejercicio que no vino', () => {
    expect(muscleSets([{ exercises, sets: [{ exerciseId: 'otro' }] }])).toEqual({});
  });
});
