import { mix, rise } from '../../land/noise'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import type { Actor, State, V3 } from '../../types'
import type { Bird } from './flock'
import { DOCK, HOLES, beachAt } from './plan'

// "fixed the holes. claude": in each hole of the pier stands a flamingo on the bed of the sea and fills it. Whoever falls in
// lands on its back, squeak, and is thrown out on the far side, once head over heels, and rolls on.

const ID = 'coast.holes'
/** How large each of them is, and seconds: it gives way, and he flies. */
const SIZES = [1.8, 2.3, 2.9] as const
const T = { dip: 0.17, fly: 0.95 }

interface Holes { /** Who has him, and since when. */ i: number; since: number; from: V3; to: V3; yaw: number; tick: number }

const back = (i: number): number => beachAt(DOCK.x, middle(i)) + 1.62 * SIZES[i]!
const middle = (i: number): number => (HOLES[i]![0] + HOLES[i]![1]) / 2

export const holes: Actor<Holes> = {
  id: ID, at: [DOCK.x, DOCK.y, -290], wakes: 90, seen: 1,
  begin: () => ({ i: -1, since: 0, from: [0, 0, 0], to: [0, 0, 0], yaw: 0, tick: 0 }),
  step(me, s) {
    me.tick = s.tick
    const r = s.ride
    if (s.held !== ID) {
      if (s.held || s.fall || s.rail || Math.abs(r.at[0] - DOCK.x) > DOCK.half + 0.4 || r.at[1] > DOCK.y - 0.22 || r.at[1] < -0.5) return
      const i = HOLES.findIndex(([a, b]) => r.at[2] < a + 0.2 && r.at[2] > b - 0.2)
      if (i < 0) return
      const north = Math.sin(r.yaw) * r.v >= 0
      const [a, b] = HOLES[i]!
      Object.assign(me, { i, since: s.tick, from: r.at, to: [DOCK.x - 0.2, DOCK.y, north ? b - 2.6 : a + 2.6], yaw: north ? Math.PI / 2 : -Math.PI / 2 })
      s.held = ID
      say(s, 'squeak', 3, r.at, 1, 'flamingo')
      return
    }
    const t = (s.tick - me.since) / 60
    const low = Math.min(me.from[1], back(me.i) - 0.5)
    const seat: V3 = [mix(me.from[0], DOCK.x, 0.6), low, mix(me.from[2], middle(me.i), 0.5)]
    if (r.kind === 'wheel') Object.assign(r, { lean: r.lean * 0.9, leanV: 0, crouch: 0, danger: 0, trouble: 0, wet: 0, up: [0, 1, 0], side: 0 })
    r.air = 10
    r.vy = 0
    if (t < T.dip) {
      const u = rise(0, T.dip, t)
      r.at = [mix(me.from[0], seat[0], u), mix(me.from[1], seat[1], u), mix(me.from[2], seat[2], u)]
      if (t + 1 / 60 >= T.dip) say(s, 'boing', 3, seat, 0.8)
      return
    }
    const u = Math.min(1, (t - T.dip) / T.fly)
    // About its axle, and the eye stays where it is.
    const over = rise(0, 1, u) * Math.PI * 2
    const [up, on] = [Math.cos(over), Math.sin(over)]
    const go = -Math.sin(me.yaw)
    r.at = [mix(seat[0], me.to[0], u), mix(seat[1], me.to[1], u) + Math.sin(u * Math.PI) * 3.1 * (1 - 0.3 * u) + 1 - up, mix(seat[2], me.to[2], u) - go * on]
    r.yaw += wrap(me.yaw - r.yaw) * 0.12
    if (r.kind === 'wheel') r.up = [0, up, go * on]
    if (u < 1) return
    s.held = null
    r.yaw = me.yaw
    r.v = 4.5
    r.air = 1
    if (r.kind === 'wheel') Object.assign(r, { help: 50, up: [0, 1, 0] })
  },
  draw() {},
}

/** Those in the holes; the one that has him gives way. */
export function holeBirds(s: State, out: Bird[]): void {
  const me = s.cast[ID] as Holes | undefined
  for (let i = 0; i < SIZES.length; i++) {
    const t = me && me.i === i && me.since ? (s.tick - me.since) / 60 : 9
    const tall = t < T.dip ? 1 - 0.3 * rise(0, T.dip, t) : t < 2 ? 1 - 0.3 * Math.cos((t - T.dip) * 17) * Math.exp(-(t - T.dip) * 4) : 1
    out.push({ at: [DOCK.x - 0.35, beachAt(DOCK.x, middle(i)), middle(i) + 0.25 * SIZES[i]!], yaw: -Math.PI / 2, size: SIZES[i]!, tall, seed: i + 20 })
  }
}
export { ID as HOLED }
