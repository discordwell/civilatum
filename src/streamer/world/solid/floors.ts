import type { Floor } from '../types'

/** The floors by number, as `Land.floor` and the shapes of `solid/` keep them. New ones go to the end. */
export const FLOORS: readonly Floor[] = [
  'plate', 'grass', 'dirt', 'sand', 'mud', 'road', 'stone', 'wood', 'metal', 'card', 'paper', 'cloth', 'rubber', 'ice', 'glass', 'wet', 'cloud',
  'wet', 'cloud',
]
export const floorNo = (f: Floor): number => FLOORS.indexOf(f)
