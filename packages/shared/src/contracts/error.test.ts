import { apiErrorSchema, errorCodes } from './error';

describe('apiErrorSchema', () => {
  it('acepta la forma estándar', () => {
    const body = { error: { code: errorCodes.notFound, message: 'No existe.' } };
    expect(apiErrorSchema.parse(body)).toEqual(body);
  });

  it.each([
    [{ statusCode: 404, message: 'Not Found' }],
    [{ error: 'Not Found' }],
    [{ error: { code: '', message: 'x' } }],
  ])('rechaza %j', (body) => {
    expect(apiErrorSchema.safeParse(body).success).toBe(false);
  });
});
