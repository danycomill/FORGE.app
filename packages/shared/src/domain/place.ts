/** Dónde está alguien en los rankings de ciudad y país. */
export type Place = { city: string | null; country: string | null };

/**
 * La ciudad y el país que le quedan a un perfil al pasar de un gym a otro (docs/05-reglas.md §5):
 * siguen al gym hasta que la persona escriba otros. `null` si no cambian.
 */
export function placeAfterGymChange(
  profile: Place,
  from: Place | null,
  to: Place | null,
): Place | null {
  const isEmpty = profile.city === null && profile.country === null;
  const followsGym =
    from !== null && profile.city === from.city && profile.country === from.country;
  return to && (isEmpty || followsGym) ? { city: to.city, country: to.country } : null;
}
