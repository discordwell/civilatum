import type { Rules } from '../../games/bigCheese/rules'
import { board } from '../../ride'
import type { Input, State, V3 } from '../../types'
import { at3 } from '../track'
import { eye, mix3, off, through, upright, type Key } from './eyes'
import type { Directed } from './told'

/** How far he lets himself lean over, in radians to his right, by the tick: at 0.95 nobody comes back. */
const LEANS: readonly (readonly [tick: number, lean: number])[] = [[0, 0], [50, 0.12], [85, -0.2], [125, 0.3], [170, -0.3], [215, 0.5], [262, 0.86], [300, 0.88], [345, 0.1], [368, -0.3], [400, 0], [436, 0], [462, 0.7], [470, 3]]
/** He is so proud that he hardly rolls; and rolls on, and does not look where. */
const PROUD = 372, ON = 425
const wants = (t: number): number => {
  const next = LEANS.findIndex(([a]) => a > t), i = next < 0 ? LEANS.length - 1 : Math.max(1, next), [[a, p], [b, q]] = [LEANS[i - 1]!, LEANS[i]!], u = Math.min(1, (t - a) / (b - a))
  return p + (q - p) * u * u * (3 - 2 * u)
}
function hand(s: State, i: number): Input {
  const r = s.ride
  if (!s.rail || r.kind !== 'wheel') return {}
  const lean = Math.max(-1, Math.min(1, (wants(i + 6) - r.lean) * 7 - r.leanV * 1.6))
  return { lean, drive: r.v < (i < PROUD ? 2.3 : i < ON ? 1.3 : 3) ? 0.8 : i >= PROUD && i < ON && r.v > 1.6 ? -0.6 : 0 }
}

/** The tick at which he is off it. */
const GONE = 486
const ROUND: readonly Key[] = [
  { t: 40, round: 92, far: 14.5, up: 0.4, wide: 0.84, over: 1.9 }, { t: 150, round: 80, far: 14.2, up: 0, wide: 0.82, over: 1.8 }, { t: 235, round: 42, far: 13.6, up: -0.8, wide: 0.82, over: 1.6 },
  { t: 300, round: 24, far: 12.4, up: -1, wide: 0.82, over: 1.5 }, { t: 370, round: 18, far: 10.4, up: -0.6, wide: 0.88, over: 1.9 }, { t: 446, round: 18, far: 9.4, up: -0.2, wide: 0.94, over: 1.9 },
]

/** A wire, eleven hats, one breath. */
export const balance: Directed = {
  name: 'balance',
  runs: {
    wire: {
      at: 'exit.wires', hats: ['cowboy', 'party', 'duck', 'viking', 'teapot', 'crown', 'pancakes', 'cone', 'sombrero', 'propeller', 'top'], long: 760, seed: 4, meets: [['save', 363], ['fall', 516]],
      set(s, w) {
        board(w, s, 'exit.wire-2', 2.4)
        Object.assign(s.rail!, { along: 3, off: [0, 0, 0] })
        s.saves = 99
        ;(s.game as Rules).day!.now = 0.45
      },
      keys: () => hand,
    },
  },
  // One breath: from the storm that sleeps behind him round to his face. When he is gone it looks at where he was.
  takes: [{ run: 'wire', from: 40, to: GONE + 120, eye(t, k, shape) {
    // It goes along the wire, and not with him who sways on it.
    const last = GONE - 44, at = Math.min(t, last), [a, b] = [at3(k.foot, 0), at3(k.foot, last)], o = mix3(a, b, at / last), l = Math.hypot(b[0] - a[0], b[2] - a[2])
    const way: V3 = [(b[0] - a[0]) / l, 0, (b[2] - a[2]) / l], { round, far, up, over, wide } = through(ROUND, 40 + at), turn = (round * Math.PI) / 180
    return eye(off(o, way, Math.cos(turn) * far, Math.sin(turn) * far, 2.6 + up), off(o, way, 0, 0, 2.6 + over), upright(shape) ? wide * 1.06 : wide)
  } }],
}
