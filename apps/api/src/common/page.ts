import type { Paginated } from '@forge/shared';
import { decodeCursor, encodeCursor, type DateIdCursor } from './cursor';

/**
 * Arma una página a partir de `limit + 1` filas: la que sobra solo dice si hay otra página.
 * El cursor sale de la última fila que se devuelve.
 */
export function toPage<Row, Item>(
  rows: Row[],
  limit: number,
  toItem: (row: Row) => Item,
  toCursor: (row: Row) => DateIdCursor,
): Paginated<Item> {
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    items: page.map(toItem),
    nextCursor: rows.length > limit && last ? encodeCursor(toCursor(last)) : null,
  };
}

export const parseCursor = (cursor: string | undefined): DateIdCursor | null =>
  cursor ? decodeCursor(cursor) : null;
