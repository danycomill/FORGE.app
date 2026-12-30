import { localDate } from '@forge/shared';
import { useEffect, useState } from 'react';

/** La hora actual, que se renueva cada `intervalMs`. */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Un valor que cambia seguido (lo que se escribe), recién cuando se queda quieto `delayMs`. */
export function useDebounced<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return settled;
}

/** Segundos que faltan hasta una fecha. */
export function useSecondsUntil(iso: string): number {
  const now = useNow(500);
  return Math.max(0, Math.ceil((Date.parse(iso) - now) / 1000));
}

/** Segundos desde una fecha, para el cronómetro del entreno. */
export function useSecondsSince(iso: string): number {
  const now = useNow(1000);
  return Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
}

/** El día de hoy en este teléfono, que cambia solo a la medianoche. */
export function useToday(): string {
  const now = useNow(60_000);
  return localDate(new Date(now), Intl.DateTimeFormat().resolvedOptions().timeZone);
}
