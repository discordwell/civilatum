import { atIn, mul, type Sink } from '../../../deadwatch/ending/mesh'
import { bathDuck, cabinetDuck, shoeDuck, tinyDuck, trolleyDuck, type RacePose } from '../../cast'
import { frameOf } from '../../ride/cars'
import { squash } from '../../land/stage'
import type { Frame, State, V3 } from '../../types'
import type { Who } from './ducks'
import type { Duck } from './state'

// The ducks as one sees them: the figures of job `cast`, posed by what they do in the race.

type Draw = (s: Sink, f: Frame, p: RacePose) => void
export const FIGURE: Record<Who, Draw> = { one: tinyDuck, tub: bathDuck, shoe: shoeDuck, trolley: trolleyDuck, cabinet: cabinetDuck }
/** How big their wheels are, to turn as they roll. */
const ROLLS: Record<Who, number> = { one: 0.462, tub: 0.336, shoe: 0.308, trolley: 0.285, cabinet: 0.253 }

/** The middle of its head, which looks along x. */
const HEAD: Record<Who, V3> = { one: [0.21, 1.98, 0], tub: [0.21, 2.25, 0], shoe: [0.21, 2.36, 0], trolley: [0.21, 2.62, 0], cabinet: [0.21, 3.26, 0] }
export const headOf = (d: Duck): Frame => {
  const f = frameOf(d.car)
  return { ...f, o: atIn(f, HEAD[d.who]) }
}

export function drawDuck(sink: Sink, d: Duck, s: State) {
  const c = d.car, hurt = d.bumped ? Math.exp(-(s.tick - d.bumped) / 9) * Math.cos((s.tick - d.bumped) * 0.7) : 0
  let f = frameOf(c)
  if (Math.abs(hurt) > 0.02) f = { ...f, y: mul(f.y, 1 - 0.14 * hurt), z: mul(f.z, 1 + 0.1 * hurt) }
  const from = sink.n
  FIGURE[d.who](sink, f, { turn: (d.gone / ROLLS[d.who]) % (Math.PI * 2), steer: -c.steer, drive: d.gone * 0.07 })
  if (c.squash) squash(sink, from, frameOf(c), c.squash)
}
