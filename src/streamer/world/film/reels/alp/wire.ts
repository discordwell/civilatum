import { TWELVE } from '../../../alp/bells'
import type { Rules } from '../../../games/alp'
import { board } from '../../../ride'
import type { Input, State, V3 } from '../../../types'
import { at3, type Track } from '../../track'
import { add, eye, mix3, off, through, upright, wayOf, type Key } from '../eyes'
import type { Directed } from '../told'

/** How far he lets himself lean, in radians to his right, by the tick. The wind comes from his left: he leans into it as one should; and then it stops. */
const LEANS: readonly (readonly [tick: number, lean: number])[] = [[0, 0], [560, 0], [610, 0.1], [660, -0.12], [710, 0.05], [787, 0], [840, -0.42], [880, -0.62], [900, -3], [2000, 0]]
/** He is on his wheel again, and careful. */
const AGAIN = 1100
const wants = (t: number): number => {
  const i = LEANS.findIndex(([a]) => a > t), [[a, p], [b, q]] = [LEANS[i - 1]!, LEANS[i]!], u = (t - a) / (b - a)
  return p + (q - p) * u * u * (3 - 2 * u)
}
const hand = (s: State, i: number): Input => {
  const r = s.ride
  if (!s.rail || r.kind !== 'wheel') return {}
  return { drive: r.v < 2.6 ? 0.7 : 0, lean: Math.max(-1, Math.min(1, ((i < AGAIN && !s.moments.some((m) => m.kind === 'save') ? wants(i + 5) : 0) - r.lean) * 7 - r.leanV * 1.6)) }
}
/** The first tick one sees, the one at which he is over, the one at which he is up again, and the last. */
const FROM = 650, OVER = 921, UP = 1086, TO = 1300
/** Far off, where he is a speck on a thread; as near as one can be while he hangs there and thinks; and away again. */
const EYES: readonly Key[] = [
  { t: FROM, round: 127, far: 50, up: 10, wide: 0.88, ahead: 15, over: 1 }, { t: 760, round: 125, far: 36, up: 6.5, wide: 0.88, ahead: 11, over: 1 }, { t: 860, round: 122, far: 15, up: 2, wide: 0.88, ahead: 4.6, over: 1 },
  { t: OVER + 15, round: 121, far: 12.6, up: 0.6, wide: 0.88, ahead: 3.6, over: 0 }, { t: UP - 30, round: 118, far: 12, up: -0.4, wide: 0.88, ahead: 3.4, over: -0.3 }, { t: UP + 40, round: 124, far: 14, up: 1.6, wide: 0.88, ahead: 4.6, over: 1 },
  { t: TO, round: 138, far: 27, up: 6, wide: 0.88, ahead: 9, over: 2 },
]
/** Where the wheel stands on the wire, evened out: it does not stop as suddenly as he does, and does not go round with him. */
const on = (k: Track, t: number): V3 => { let sum: V3 = [0, 0, 0]; for (let i = -24; i <= 24; i += 4) sum = add(sum, at3(k.foot, Math.max(0, Math.min(k.speed.length - 1, t + i)))); return [sum[0] / 13, sum[1] / 13, sum[2] / 13] }
/** Over the clouds to the great bell, and the wind blows. */
export const wire: Directed = {
  name: 'wire',
  runs: {
    over: {
      at: 'rocks.wire', play: 'alp', kept: { bells: [...TWELVE] }, long: 1400, seed: 1, meets: [['topples', OVER], ['save', UP]],
      set(s, w) {
        board(w, s, 'rocks.wire', 2.4)
        Object.assign(s.rail!, { along: 18, off: [0, 0, 0] })
        Object.assign(s.game as Rules, { hour: 0.66, told: -1, eve: { is: 'calls', tick: 0, shown: -1000 } })
      },
      keys: () => hand,
    },
  },
  // One breath.
  takes: [{ run: 'over', from: FROM, to: TO, eye(t, k, shape) {
    const tall = upright(shape), key = through(EYES, FROM + t), o = add(on(k, t), [0, 0.2, 0]), f = wayOf(k, 0), a = ((key.round + (tall ? 24 : 0)) * Math.PI) / 180, far = key.far * (tall ? 1.12 : 1)
    return eye(off(o, f, Math.cos(a) * far, Math.sin(a) * far, key.up), off(o, f, key.ahead, 0, key.over), key.wide)
  } }],
}
