import { loginRequestSchema, registerRequestSchema } from './auth';

const valid = {
  email: '  Ana@Example.COM ',
  password: 'una-clave-segura',
  username: 'Ana.Fit_9',
  displayName: ' Ana ',
};

describe('registerRequestSchema', () => {
  it('normaliza email, usuario y nombre', () => {
    expect(registerRequestSchema.parse(valid)).toEqual({
      email: 'ana@example.com',
      password: 'una-clave-segura',
      username: 'ana.fit_9',
      displayName: 'Ana',
    });
  });

  it.each([
    ['un email inválido', { email: 'ana' }],
    ['una contraseña corta', { password: '1234567' }],
    ['una contraseña enorme', { password: 'x'.repeat(129) }],
    ['un usuario corto', { username: 'an' }],
    ['un usuario con espacios', { username: 'ana fit' }],
    ['un usuario con acentos', { username: 'añá' }],
    ['un nombre vacío', { displayName: '   ' }],
  ])('rechaza %s', (_case, override) => {
    expect(registerRequestSchema.safeParse({ ...valid, ...override }).success).toBe(false);
  });

  it('explica en español un email inválido', () => {
    const result = registerRequestSchema.safeParse({ ...valid, email: 'ana' });
    expect(result.error?.issues[0]?.message).toBe('Escribe un email válido.');
  });
});

describe('loginRequestSchema', () => {
  it('acepta cualquier contraseña no vacía', () => {
    expect(loginRequestSchema.parse({ email: 'ANA@example.com', password: 'x' })).toEqual({
      email: 'ana@example.com',
      password: 'x',
    });
  });

  it('pide en español la contraseña vacía', () => {
    const result = loginRequestSchema.safeParse({ email: 'ana@example.com', password: '' });
    expect(result.error?.issues[0]?.message).toBe('Escribe tu contraseña.');
  });
});
