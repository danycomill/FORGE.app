/** Las columnas `@db.Date` viajan como medianoche UTC del día calendario `YYYY-MM-DD`. */
export const toDbDate = (date: string): Date => new Date(`${date}T00:00:00.000Z`);

export const fromDbDate = (date: Date): string => date.toISOString().slice(0, 10);
