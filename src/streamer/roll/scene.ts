import { FLOATS, type Sink } from '../deadwatch/ending/mesh'
import { COURSES } from './course'
import { accents, scenery } from './effects'
import { glitched } from './glitches'
import { heap } from './heap'
import { press } from './heap/tower'
import { litter } from './litter'
import { ease } from './math'
import { rider } from './rider'
import { STUFF as WORLD } from '../world/types'
import { STUFF, type Look, type Shot, type State } from './types'

const PAPER = WORLD.paper
// Who moves in the climb. The Heap itself stands in the island (world/places/heap/basket.ts), and the island's painter draws all of it.

/** Everybody but him, and what he has done to the things on the way. */
export function company(m: Sink, s: State, look: Look, shot: Shot) {
  const from = m.n
  heap(COURSES[s.course]).live(m, m, s, look, shot)
  // Flat paint is paper: it lies in the shade like everything else.
  for (let i = from + 9; i < m.n; i += FLOATS) if (m.data[i] === STUFF.flat) m.data[i] = PAPER
  litter(m, s, shot)
  scenery(m, s)
}

/** He and his wheel, and what belongs to him. */
export function himself(m: Sink, s: State, look: Look) {
  const from = m.n
  if (!glitched(m, s)) rider(m, s)
  accents(m, s)
  if (s.course !== 'full' || s.x <= 255 || s.fall || s.air) return
  // Up onto the button, and down with it.
  const lift = ease((s.x - 255.35) / 0.63) * 0.37 * (1 - press(s, look))
  for (let i = from + 1; i < m.n; i += FLOATS) m.data[i] += lift
}
