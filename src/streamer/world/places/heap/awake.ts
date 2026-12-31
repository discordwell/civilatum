import { FLOATS, len, sub, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { COURSES } from '../../../roll/course'
import { button as cap, press } from '../../../roll/heap/tower'
import { company } from '../../../roll/scene'
import type { Look as ClimbLook, Shot as ClimbShot } from '../../../roll/types'
import type { Actor, Shot, Site, State } from '../../types'
import { gateOf, TOP } from './gate'
import { CLIMB } from './shape'

// What moves in the basket, for whoever is not in the climb: the button on the top, which is the same one in there, out here and in the show; and everybody else, as he has left them, as
// long as he is near (Gate.left). When he has gone they are still shapes (basket.ts).

/** Whatever `draw` writes stands as high as the climb does. */
export function up(m: Sink, draw: () => void): void {
  const from = m.n
  draw()
  for (let i = from + 1; i < m.n; i += FLOATS) m.data[i]! += CLIMB
}
/** Everything else is tested. A page that does not say so means the finished game. */
export const isLit = (s: State): boolean => s.lit !== false

/** What the island's eye sees, as the climb wants to know it. */
function there({ vp, at, aim, wide }: Shot): ClimbShot {
  const low = Float32Array.from(vp), way = sub(at, aim)
  for (let r = 0; r < 4; r++) low[12 + r]! += vp[4 + r]! * CLIMB
  return { vp: low, eye: unit(way), aim: [aim[0], aim[1] - CLIMB, aim[2]], size: 2 * Math.tan(wide / 2) * len(way), where: 0, fit: 1, far: 0, roll: 0, inside: 0, night: 0, hub: [0, 0, 0] }
}

const button: Actor<0> = {
  id: 'heap.button', at: TOP, wakes: 1e9, seen: 900, sudden: true, begin: () => 0, step() {},
  draw(_me, sink, s, shot) {
    const me = gateOf(s), look: ClimbLook = { lit: isLit(s) }
    up(sink, () => cap(sink, COURSES.full, isLit(s), me?.climb ? press(me.climb, look) : me?.down ?? 0, len(sub(shot.at, TOP)) > 60))
  },
}
const others: Actor<0> = {
  id: 'heap.others', at: TOP, wakes: 1e9, seen: 240, sudden: true, begin: () => 0, step() {},
  draw(_me, sink, s, shot) {
    const c = gateOf(s)?.left
    if (c) up(sink, () => company(sink, c, { lit: isLit(s) }, there(shot)))
  },
}
/** Whoever has them awake: he in the climb, or he who has just come out of it. */
export const someone = (s: State): boolean => !!gateOf(s)?.climb || !!gateOf(s)?.left
export function awake(site: Site): void {
  site.actor(button)
  site.actor(others)
}
