import { paginated, userSummarySchema } from './common';
import { attemptSummarySchema, createDuelRequestSchema } from './duels';
import { exercisesQuerySchema } from './exercises';
import { gymsQuerySchema } from './gyms';
import { notificationSettingsSchema, registerPushTokenRequestSchema } from './push';
import { saveRoutineRequestSchema } from './routines';
import { presignUploadRequestSchema } from './uploads';
import { updateMeRequestSchema } from './users';
import { upsertSetRequestSchema } from './workouts';

const uuid = '0b6c6f3e-6a3b-4b8e-9d1a-2f4c5e6a7b8c';

describe('gymsQuerySchema', () => {
  it('convierte near en coordenadas', () => {
    expect(gymsQuerySchema.parse({ near: '-34.5875,-58.4201' })).toEqual({
      near: { lat: -34.5875, lng: -58.4201 },
    });
  });

  it.each(['abc', '-91,0', '0,181', '10'])('rechaza near=%s', (near) => {
    expect(gymsQuerySchema.safeParse({ near }).success).toBe(false);
  });
});

describe('exercisesQuerySchema', () => {
  it('lee poseSupported desde el query string', () => {
    expect(exercisesQuerySchema.parse({ poseSupported: 'true' }).poseSupported).toBe(true);
    expect(exercisesQuerySchema.parse({ poseSupported: 'false' }).poseSupported).toBe(false);
  });
});

describe('upsertSetRequestSchema', () => {
  it('completa los campos que faltan con null', () => {
    expect(upsertSetRequestSchema.parse({ exerciseId: uuid, order: 0, reps: 12 })).toEqual({
      exerciseId: uuid,
      order: 0,
      weightKg: null,
      reps: 12,
      durationSec: null,
      completedAt: null,
    });
  });

  it.each([
    ['kilos negativos', { weightKg: -5 }],
    ['más de 2 decimales', { weightKg: 82.555 }],
    ['un peso absurdo', { weightKg: 8250 }],
    ['reps con coma', { reps: 10.5 }],
  ])('rechaza %s', (_case, override) => {
    const body = { exerciseId: uuid, order: 0, ...override };
    expect(upsertSetRequestSchema.safeParse(body).success).toBe(false);
  });

  it('acepta 82,5 kg', () => {
    const body = { exerciseId: uuid, order: 0, weightKg: 82.5, reps: 5 };
    expect(upsertSetRequestSchema.parse(body).weightKg).toBe(82.5);
  });
});

describe('updateMeRequestSchema', () => {
  it('acepta un cambio parcial', () => {
    expect(updateMeRequestSchema.parse({ weeklyGoal: 5 })).toEqual({ weeklyGoal: 5 });
  });

  it('valida la zona horaria y la meta semanal', () => {
    expect(
      updateMeRequestSchema.safeParse({ timezone: 'America/Argentina/Buenos_Aires' }).success,
    ).toBe(true);
    expect(updateMeRequestSchema.safeParse({ timezone: 'Marte/Olympus' }).success).toBe(false);
    expect(updateMeRequestSchema.safeParse({ weeklyGoal: 7 }).success).toBe(false);
  });

  it.each([20, 82.5, 82.55, 400, null])('acepta un peso de %s', (bodyweightKg) => {
    expect(updateMeRequestSchema.parse({ bodyweightKg })).toEqual({ bodyweightKg });
  });

  it.each([19.99, 400.5, 82.555, Number.NaN])('rechaza un peso de %s', (bodyweightKg) => {
    const result = updateMeRequestSchema.safeParse({ bodyweightKg });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Escribe un peso entre 20 y 400 kg, o déjalo vacío.',
    ]);
  });

  it('explica en español qué falta en el nombre y la ciudad', () => {
    const result = updateMeRequestSchema.safeParse({ displayName: '  ', city: 'X' });
    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Escribe tu nombre.',
      'Escribe al menos 2 letras.',
    ]);
  });
});

describe('saveRoutineRequestSchema', () => {
  it('exige al menos un ejercicio', () => {
    expect(saveRoutineRequestSchema.safeParse({ title: 'Push', items: [] }).success).toBe(false);
  });
});

describe('attemptSummarySchema', () => {
  const attempt = {
    exerciseId: uuid,
    reps: 3,
    rejectedReps: 1,
    durationSec: 60,
    formScore: 92.5,
    repTimestamps: [1.2, 2.4, 3.7],
    angleSummary: { codo: [72, 171] },
    avgConfidence: 0.87,
    device: 'Pixel 8',
    appVersion: '0.1.0',
  };

  it('acepta un resumen válido', () => {
    expect(attemptSummarySchema.parse(attempt)).toEqual(attempt);
  });

  it('rechaza confianza fuera de rango', () => {
    expect(attemptSummarySchema.safeParse({ ...attempt, avgConfidence: 1.2 }).success).toBe(false);
  });
});

describe('createDuelRequestSchema', () => {
  it('usa la modalidad de 60 s por defecto', () => {
    const parsed = createDuelRequestSchema.parse({ opponentId: uuid, exerciseId: uuid });
    expect(parsed.mode).toBe('max_reps_60s');
  });
});

describe('push', () => {
  it('valida el token de Expo', () => {
    const ok = { token: 'ExponentPushToken[abc123]', platform: 'ios' };
    expect(registerPushTokenRequestSchema.safeParse(ok).success).toBe(true);
    expect(registerPushTokenRequestSchema.safeParse({ ...ok, token: 'abc' }).success).toBe(false);
  });

  it('solo acepta tipos de notificación conocidos', () => {
    expect(notificationSettingsSchema.safeParse({ likes: false }).success).toBe(true);
    expect(notificationSettingsSchema.safeParse({ spam: true }).success).toBe(false);
  });
});

describe('presignUploadRequestSchema', () => {
  it('rechaza imágenes de más de 5 MB o de otro tipo', () => {
    const ok = { kind: 'avatar', contentType: 'image/jpeg', sizeBytes: 1024 };
    expect(presignUploadRequestSchema.safeParse(ok).success).toBe(true);
    expect(
      presignUploadRequestSchema.safeParse({ ...ok, sizeBytes: 6 * 1024 * 1024 }).success,
    ).toBe(false);
    expect(presignUploadRequestSchema.safeParse({ ...ok, contentType: 'image/gif' }).success).toBe(
      false,
    );
  });
});

describe('paginated', () => {
  it('arma la forma de una página', () => {
    const page = paginated(userSummarySchema);
    expect(page.safeParse({ items: [], nextCursor: null }).success).toBe(true);
    expect(page.safeParse({ items: [] }).success).toBe(false);
  });
});
