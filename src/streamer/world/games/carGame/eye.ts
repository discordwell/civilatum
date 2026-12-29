import { add, mix3 } from '../../../deadwatch/ending/mesh'
import { ease } from '../../../roll/math'
import { heart } from '../../ride/cars'
import type { Car, Eye, State, V3 } from '../../types'
import { LANES, PLATE } from './lanes'
import { planOf } from './plan'
import type { Rules } from './rules'
import { TALL } from './rooms'

// Where one looks from when it is not simply behind him: at the title before he sets off, from far enough back when a house
// comes down, and into his face when he has won.

const UP: V3 = [0, 1, 0]
const TITLE: Eye = { at: [-65, PLATE.top + 5, 265.5], aim: [-32, PLATE.top + 3.3, 265.7], up: UP, wide: 0.785 }

export const between = (a: Eye, b: Eye, k: number): Eye => {
  const u = ease(k)
  return { at: mix3(a.at, b.at, u), aim: mix3(a.aim, b.aim, u), up: mix3(a.up, b.up, u), wide: a.wide + (b.wide - a.wide) * u }
}

export function eye(r: Rules, s: State, behind: Eye): Eye | null {
  const t = s.tick - r.since
  const c = s.ride as Car
  switch (r.scene) {
    case 'ready': {
      // It breathes a little, so that one sees that nothing has stopped.
      const x = Math.sin(s.tick / 90) * 0.25
      return { ...TITLE, at: add(TITLE.at, [0, x * 0.4, x]) }
    }
    case 'drive': {
      const from = r.began === r.since && t < 84 ? between(TITLE, behind, t / 84) : behind
      // A wall goes off: it looks from a little higher, and wider.
      const b = s.tick - r.burst
      const k = b < 70 ? ease(b / 10) * (1 - ease((b - 40) / 30)) : 0
      return k ? { ...from, at: add(from.at, UP, 0.9 * k), wide: from.wide + 0.13 * k } : from
    }
    case 'house': {
      const l = LANES[planOf(r.round).tall!.lane]!
      const wide: Eye = { at: l.at(79, -9, 6.4), aim: l.at(104, 0.4, 5.6), up: UP, wide: 0.66 }
      const near: Eye = { at: l.at(TALL.stop - 9.5, -4.4, 3.7), aim: l.at(TALL.stop, 0.5, 2.1), up: UP, wide: 0.62 }
      return t < 200 ? between(behind, wide, t / 46) : between(wide, near, (t - 236) / 40)
    }
    case 'won': {
      // From before him, with all that falls behind him.
      const f: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], right: V3 = [-f[2], 0, f[0]]
      const h = heart(c), k = ease(t / 200)
      return { at: add(add(add(h, f, 9.5 + k * 1.5), right, -3.2), UP, 1.5 + k * 1.2), aim: add(add(h, right, 1.6), UP, 1.5), up: UP, wide: 0.72 }
    }
    default: return null
  }
}
