import type { Rules } from '../../games/bigCheese/rules'
import { stick } from '../../isle/pocket'
import { wrap } from '../../ride/tuning'
import type { Input, State, Wheel, World } from '../../types'
import { face } from './face'
import type { Directed } from './told'

/** Where he draws it: how large, and which way its crown points. */
const FACE = face(192, -62, 27, 330)

/** It is morning, nobody wants a lift, and there is a marker in his cheese. */
const inked = (s: State, w: World): void => {
  ;(s.game as Rules).day!.now = 0.3
  stick(s, w, s.ride as Wheel, { kind: 'pen', home: 'gift-pen-20-240', n: 0, tick: 0 })
}
/** Along a line with bends in it: as fast as they let him, and never across a corner. */
function traces(line: readonly (readonly [x: number, z: number])[], most: number): (s: State) => Input {
  let k = 0
  return ({ ride: { at: [x, , z], v, yaw } }) => {
    const far = (i: number): number => Math.hypot(line[i]![0] - x, line[i]![1] - z)
    while (k < line.length - 1 && far(k + 1) <= far(k) + 0.02) k++
    if (k >= line.length - 2) return { drive: Math.abs(v) > 0.3 ? -Math.sign(v) * Math.min(1, Math.abs(v) / 2) : 0 }
    const at = (d: number): readonly [number, number] => line[Math.min(line.length - 1, k + Math.round(d * 2))]!
    const [tx, tz] = at(1.1 + v * 0.3), off = wrap(Math.atan2(z - tz, tx - x) - yaw)
    // How much it turns in the next metres.
    const way = (d: number): number => { const [a, b] = [at(d), at(d + 1)]; return Math.atan2(a[1] - b[1], b[0] - a[0]) }
    const bends = Math.max(...[0, 2, 4].map((d) => Math.abs(wrap(way(d + 2) - way(d))) / 2)), want = Math.min(most, 0.78 / Math.max(0.05, bends), 1 + (line.length - k) * 0.25)
    return { drive: v < want ? 1 : v > want + 0.5 ? -0.7 : 0, lean: Math.max(-1, Math.min(1, -off * 2.4)) }
  }
}
const [from, next] = [FACE[0]!, FACE[3]!]
export const marker: Directed = {
  name: 'marker',
  runs: {
    draws: {
      at: [from[0], from[1], (Math.atan2(from[1] - next[1], next[0] - from[0]) * 180) / Math.PI], long: 7200, seed: 1, meets: [],
      kept: { beta: false, seen: ['plate'], brought: ['grandma', 'dummy', 'cake', 'green'], way: 0 },
      set: (s, w) => { inked(s, w); Object.assign(s.ride, { v: 4 }) }, keys: () => traces(FACE, 10),
    },
  },
  takes: [{ run: 'draws', from: 6800, to: 7190 }],
}
