// Which place the tram stops at on which day, and how far on its matches begin: nobody starts from nothing on day 8.
import type { Opener } from './engine'

const DAYS: readonly Opener[] = [
  { ground: 'depot', round: 1, gun: 'pistol' },
  { ground: 'depot', round: 1, gun: 'pistol' },
  { ground: 'depot', round: 2, gun: 'pistol' },
  { ground: 'office', round: 2, gun: 'pistol' },
  { ground: 'office', round: 2, gun: 'pistol' },
  { ground: 'depot', round: 3, gun: 'pistol' },
  { ground: 'office', round: 3, gun: 'shotgun' },
  { ground: 'depot', round: 4, gun: 'shotgun' },
  { ground: 'office', round: 4, gun: 'shotgun' },
]

/** The first day the tram stops at the office. */
export const OFFICE_DAY = DAYS.findIndex((d) => d.ground === 'office') + 1

/** From day 10 on, one place and the other in turn. */
export const opensOn = (day: number): Opener => DAYS[day - 1] ?? DAYS[day % 2 ? 8 : 7]!
