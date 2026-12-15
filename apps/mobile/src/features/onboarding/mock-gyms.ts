import type { Gym } from '@forge/shared';

export type GymOption = Pick<Gym, 'id' | 'name' | 'address' | 'city'>;

/**
 * Gyms simulados para el onboarding hasta que exista la API de gyms y el check-in (T-10). Son los
 * mismos del seed de la API. La elección todavía no se guarda en la cuenta.
 */
export const MOCK_GYMS: readonly GymOption[] = [
  {
    id: 'demo-palermo',
    name: 'FORGE Demo Palermo',
    address: 'Av. Santa Fe 3200',
    city: 'Buenos Aires',
  },
  {
    id: 'demo-belgrano',
    name: 'FORGE Demo Belgrano',
    address: 'Av. Cabildo 2000',
    city: 'Buenos Aires',
  },
  {
    id: 'demo-caballito',
    name: 'FORGE Demo Caballito',
    address: 'Av. Rivadavia 5000',
    city: 'Buenos Aires',
  },
  {
    id: 'demo-microcentro',
    name: 'FORGE Demo Microcentro',
    address: 'Florida 500',
    city: 'Buenos Aires',
  },
  {
    id: 'demo-cordoba',
    name: 'FORGE Demo Córdoba Centro',
    address: 'Bv. San Juan 300',
    city: 'Córdoba',
  },
];

/** Primera y última tilde suelta (U+0300 a U+036F) que deja `normalize('NFD')`. */
const FIRST_ACCENT = 0x300;
const LAST_ACCENT = 0x36f;

/** Para buscar sin importar mayúsculas ni tildes: "cordoba" encuentra "Córdoba". */
export function normalizeSearch(text: string): string {
  return Array.from(text.normalize('NFD'))
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code < FIRST_ACCENT || code > LAST_ACCENT;
    })
    .join('')
    .toLowerCase()
    .trim();
}

export function searchGyms(gyms: readonly GymOption[], query: string): GymOption[] {
  const q = normalizeSearch(query);
  if (!q) return [...gyms];
  return gyms.filter((gym) =>
    [gym.name, gym.city, gym.address].some((field) => normalizeSearch(field).includes(q)),
  );
}
