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
