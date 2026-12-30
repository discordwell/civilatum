import type { Site, State, V3 } from '../../types'
import { find } from '../finds'
import { cursorOf } from './state'

/** Whoever has got away from it into the folder gets what only it has: a white glove with one finger up. It comes down from where the arrow is, onto the others. */
export function prize(site: Site): void {
  const { x, z } = { x: 0, z: 171 }
  find(site, 'glove', x, z, { y: 9, given: (s: State): V3 | null => (cursorOf(s)?.won && !s.fall && !s.held && !s.ride.air ? [s.ride.at[0], s.ride.at[1] + 8, s.ride.at[2]] : null) })
}
