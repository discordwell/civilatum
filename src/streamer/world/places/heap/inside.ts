import { FLOATS, type Sink } from '../../../deadwatch/ending/mesh'
import { hourAt } from '../../../roll/hours'
import { lens } from '../../../roll/lens'
import { tread } from '../../../roll/heap/tread'
import { company, himself } from '../../../roll/scene'
import type { Look as ClimbLook, Shot as ClimbShot, State as Climb } from '../../../roll/types'
import type { Look, State, Take, V3 } from '../../types'
import { ASLEEP } from './basket'
import { climbOf } from './gate'
import { CLIMB } from './shape'

// The climb, seen: it goes on where it stands, on the top of the Heap, and the island's painter draws it with everything else. What roll/ says in its own
// heights is lifted up there.

const lift = ([x, y, z]: V3): V3 => [x, y + CLIMB, z]
/** Whatever `draw` writes stands so much higher. */
function up(m: Sink, draw: () => void): void {
  const from = m.n
  draw()
  for (let i = from + 1; i < m.n; i += FLOATS) m.data[i]! += CLIMB
}

interface Eyes { see: ReturnType<typeof lens>; shot: ClimbShot; look: ClimbLook }
const eyes = new WeakMap<Climb, Eyes>()
/** What the climb's own words over the picture ask: the last picture in its own terms. */
export const seenOf = (c: Climb): Eyes | undefined => eyes.get(c)

/** What the page says, as roll/ wants to hear it. */
const told = (s: State, look: Look, w: number, h: number): ClimbLook => ({
  lit: s.lit, calm: look.calm, px: h, face: look.face ? { x: look.face.x / w, y: look.face.y / h, w: look.face.w / w, h: look.face.h / h } : undefined,
})

export function takes(s: State, look: Look, w: number, h: number): Take | null {
  const c = climbOf(s)
  if (!c) return null
  const mine = told(s, look, w, h)
  const see = eyes.get(c)?.see ?? lens()
  const shot = see(c, w, h, mine)
  eyes.set(c, { see, shot, look: mine })
  const { at, aim, up: over, wide } = shot.lens!
  const [x, y, z, dark] = tread(c)
  const him: V3 = c.fall ? lift(shot.aim) : [x, y + CLIMB, z]
  return {
    eye: { at: lift(at), aim: lift(aim), up: over, wide, on: lift(shot.aim), open: 1 - shot.far },
    look: { weather: { ...look.weather, ...hourAt(c) }, gone: ASLEEP },
    s: { ...s, ride: { ...s.ride, at: him, air: -9 * Math.log(Math.max(1e-3, dark)) } },
    others: (m) => up(m, () => company(m, c, mine, shot)),
    him: (m) => up(m, () => himself(m, c, mine)),
  }
}
