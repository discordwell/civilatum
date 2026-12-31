import type { Rules } from '../../games/bigCheese/rules'
import { liftsOf, type LiftMe } from '../../isle/lift'
import { giftsOf } from '../../isle/pocket/rules'
import { along } from '../../places/ring/road'
import type { State, World } from '../../types'
import { ease, eye, goes, mix, upright } from './eyes'
import type { Directed } from './told'

// Four of them want a ride, and he says yes four times. Over the way into the first of the games hangs a bar, and on it is written how high one may be.

const WHO = ['green', 'grandma', 'dummy', 'cake'] as const
/** Where the first of them waits on the ring road, so many metres from one to the next; and where he comes from. */
const FIRST = 838, APART = 5.5, FROM = FIRST - 17
/** The bar (places/ring/gates.ts), and how far before it he begins. */
const BAR = 176, RUN_UP = 24
/** The tick at which it knocks. */
const TONK = 169
const meOf = (s: State, w: World, id: string): LiftMe => (s.cast[id] ??= liftsOf(w).find((a) => a.id === id)!.begin(() => 0.5)) as LiftMe
const start = along(FROM)
/** Nobody else comes to him, and no rubber duck lies by the gate: he had rolled over it, and all its ducklings came running past the lens as the bar took the cake off (2026-12-31). */
function alone(s: State): void {
  Object.assign(s.cast.first as object, { on: false, duck: null, comer: null })
  giftsOf(s).away['gift-duck-0-181'] = 1e9
}

export const tower: Directed = {
  name: 'tower',
  runs: {
    road: {
      at: [start.x, start.z, (start.yaw * 180) / Math.PI], long: 340, seed: 1, meets: [['lift-on', 73], ['lift-on', 241]], keys: () => () => ({ drive: 1 }),
      set(s, w) {
        alone(s)
        ;(s.game as Rules).day!.now = 0.3
        Object.assign(s.ride, { v: 7 })
        for (const [i, id] of WHO.entries()) {
          const p = along(FIRST + i * APART, i < 3 ? 2.6 : -2.6)
          Object.assign(meOf(s, w, id), { at: [p.x, w.solid.under(p.x, 30, p.z)?.y ?? 6, p.z], yaw: p.yaw + Math.PI, stop: undefined })
        }
      },
    },
    bar: {
      at: [0, BAR - RUN_UP, -90], long: 420, seed: 1, meets: [['tonk', TONK]], keys: () => () => ({ drive: 1 }),
      set(s, w) {
        alone(s)
        ;(s.game as Rules).day!.now = 0.3
        Object.assign(s.ride, { v: 7.4 })
        for (const [i, id] of WHO.entries()) Object.assign(meOf(s, w, id), { does: 'rides', at: [0, 9, BAR - RUN_UP], nth: i, rode: 1 })
      },
    },
  },
  takes: [
    // It grows, and the eye goes back with it.
    { run: 'road', from: 22, to: 286, eye: (t, k, shape, w) => {
      const u = ease(t, 30, 236)
      return goes(w, k, t, { t, round: mix(36, 24, u), far: mix(9.5, 21.5, u), up: mix(0.3, 1.4, u), wide: upright(shape) ? 0.98 : 0.88, ahead: 0.5, over: mix(1.7, 4.9, u) })
    } },
    // It says so.
    { run: 'bar', from: 62, to: 118, eye: (_t, _k, shape) => (upright(shape) ? eye([1.1, 9.9, 179.5], [-0.2, 10.3, 170], 1.12) : eye([-3.2, 9.9, 179.6], [0.1, 10.1, 170], 1)) },
    { run: 'bar', from: 118, to: TONK + 34, eye: (_t, _k, shape) => (upright(shape) ? eye([17.5, 5.6, 165.5], [0, 9.8, 174.6], 1.02) : eye([16, 5.2, 167], [0, 9.6, 174.6], 0.98)) },
    { run: 'bar', from: TONK + 34, to: TONK + 104, eye: (_t, _k, shape) => (upright(shape) ? eye([5.6, 5.4, 196.5], [-0.8, 6.8, 178], 0.86) : eye([5.4, 5.2, 195.6], [-1, 6.6, 178], 0.82)) },
    // They have not read it, and they are not cross either.
    { run: 'bar', from: TONK + 104, to: TONK + 184, eye: (t, k, shape, w) => goes(w, k, t, { t, round: 26, far: 14.5, up: 1.1, wide: upright(shape) ? 0.96 : 0.86, ahead: -2, over: 3 }) },
  ],
}
