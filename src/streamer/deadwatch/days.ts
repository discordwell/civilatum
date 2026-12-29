// Which place the tram stops at on which day, and how far on its matches begin: nobody starts from nothing on day 8.
import type { Opener } from './engine'

const DAYS: readonly Opener[] = [
  { ground: 'depot', round: 1, gun: 'pistol' },
  { ground: 'depot', round: 1, gun: 'pistol' },
  { ground: 'depot', round: 2, gun: 'pistol' },
  { ground: 'office', round: 2, gun: 'pistol' },
  { ground: 'office', round: 2, gun: 'pistol' },
  { ground: 'baths', round: 2, gun: 'pistol' },
  { ground: 'depot', round: 3, gun: 'shotgun' },
  { ground: 'office', round: 4, gun: 'shotgun' },
  { ground: 'baths', round: 4, gun: 'shotgun' },
  { ground: 'depot', round: 4, gun: 'shotgun' },
]

/** The first days it stops at the office, and at the baths. */
export const OFFICE_DAY = DAYS.findIndex((d) => d.ground === 'office') + 1
export const BATHS_DAY = DAYS.findIndex((d) => d.ground === 'baths') + 1

/** After those, one place after the other. */
export const opensOn = (day: number): Opener => DAYS[day - 1] ?? DAYS[7 + ((day - 8) % 3)]!
