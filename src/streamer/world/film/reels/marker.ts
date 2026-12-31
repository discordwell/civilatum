import type { Rules } from '../../games/bigCheese/rules'
import { stick } from '../../isle/pocket'
import { HOURS } from '../../isle/story/hour'
import { wrap } from '../../ride/tuning'
import type { Input, State, Wheel, World } from '../../types'
import { ease, eye, goes, mix, mix3, upright } from './eyes'
import { face } from './face'
import { along, brake } from './hands'
import type { Directed } from './told'

/** Where he draws it: how large, and which way its crown points. */
const FACE = face(192, -62, 27, 330)

/** It is morning (and noon when he is done), nobody wants a lift, and there is a marker in his cheese. */
const inked = (s: State, w: World, now = 0.3): void => {
  ;(s.game as Rules).day!.now = now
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
/** Nobody whom he has not brought home yet stands about. */
const kept = { beta: false, seen: ['plate'], brought: ['grandma', 'dummy', 'cake', 'green'] }
const degrees = (yaw: number): number => (yaw * 180) / Math.PI
/** The tick from which on the run that draws is only a circle more of him; and at which he stands. */
const STANDS = 6035

export const marker: Directed = {
  name: 'marker',
  runs: {
    bow: {
      at: [-2, 166, 200], long: 560, seed: 1, kept, meets: [['rail', 312]], set: (s, w) => { inked(s, w); Object.assign(s.ride, { v: 6 }) },
      keys: () => along([[-10, 158], [-14, 146], [-20, 138], [-52, 138], [-90, 138], [-100, 140]], 9),
    },
    brick: { at: [-4, 202, 180], long: 420, seed: 1, kept, meets: [], set: (s, w) => { inked(s, w); Object.assign(s.ride, { v: 6 }) }, keys: () => along([[-14, 202], [-30, 202], [-33, 204], [-33, 212], [-33, 226]], 7) },
    sees: {
      at: [from[0], from[1], degrees(Math.atan2(from[1] - next[1], next[0] - from[0]))], long: 700, seed: 1, kept, meets: [], set: (s, w) => { inked(s, w); Object.assign(s.ride, { v: 4 }) },
      keys: () => { const go = traces(FACE, 10); return (s, i) => (i > 420 ? brake(s) : go(s)) },
    },
    draws: {
      at: [from[0], from[1], degrees(Math.atan2(from[1] - next[1], next[0] - from[0]))], long: STANDS + 240, seed: 1, kept, meets: [],
      set: (s, w) => { inked(s, w, HOURS.noon); Object.assign(s.ride, { v: 4 }) }, keys: () => traces(FACE, 10),
    },
  },
  takes: [
    // What sticks in his cheese, and what comes of it.
    { run: 'sees', from: 150, to: 222, eye: (t, k, shape, w) => goes(w, k, t, { t, round: mix(-128, -112, ease(t, 0, 72)), far: upright(shape) ? 6.4 : 5.6, up: -0.7, wide: upright(shape) ? 1.02 : 0.9, ahead: 0.2, over: -0.5 }) },
    { run: 'brick', from: 158, to: 202, eye: (t, k, shape, w) => goes(w, k, t, { t, round: 34, far: 8.6, up: 2.6, wide: upright(shape) ? 1.05 : 0.92, ahead: -1.8, over: 0 }) },
    { run: 'bow', from: 414, to: 462, eye: (t, k, shape, w) => goes(w, k, t, { t, round: 40, far: 8.6, up: 4.6, wide: upright(shape) ? 1.1 : 0.98, ahead: -1.6, over: -0.4 }) },
    // He sees it: the line, what he stands on, you.
    { run: 'sees', from: 544, to: 656, eye: (t, k, shape, w) => goes(w, k, t, { t, round: -58, far: upright(shape) ? 7.6 : 6.4, up: 1.3, wide: upright(shape) ? 1 : 0.86, ahead: upright(shape) ? -0.5 : -1.5, over: 0.45 }) },
    { run: 'draws', from: 5230, to: 5282, eye: (t, k, shape, w) => goes(w, k, t, { t, round: 140, far: 8.6, up: 1.5, wide: upright(shape) ? 1.1 : 0.98, ahead: 1.5, over: 0 }) },
    // Up, and up, and there it is.
    { run: 'draws', from: STANDS - 146, to: STANDS + 36, eye: (t, k, shape, w) => {
      const low = goes(w, k, t, { t, round: -148, far: 8.5, up: 2.2, wide: 0.92, ahead: 2, over: 0.4 }), u = ease(t, 8, 146), v = ease(t, 0, 146) ** 1.4
      return eye(mix3(low.at, upright(shape) ? [158, 150, -82] : [165, 124, -78], v), mix3(low.aim, [193, 11, -61.5], u), mix(0.92, upright(shape) ? 0.86 : 0.84, u), { up: [0.866 * u ** 2, 1 - u ** 2 * 0.9, 0.5 * u ** 2], soft: mix(0.3, 0, u) })
    } },
  ],
}
