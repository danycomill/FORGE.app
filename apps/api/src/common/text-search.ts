import { Prisma } from '../generated/prisma/client';

/** Minúsculas y sin acentos, igual que `plain` del lado de SQL. */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\p{Diacritic}\0]/gu, '')
    .toLowerCase();

/** Una columna en minúsculas y sin acentos, para comparar con un texto pasado por `normalize`. */
export const plain = (column: Prisma.Sql) =>
  Prisma.sql`TRANSLATE(LOWER(${column}), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc')`;
