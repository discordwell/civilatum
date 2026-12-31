import { say, throwHim } from '../../ride'
import { clamp, DT, G, wrap } from '../../ride/tuning'
import type { Actor, Body, Shot, Sink, State, V3 } from '../../types'

// Whatever throws him to where he wants to go: a trampoline, a blanket, an ox. He flies there by himself, and comes down on it with his face
// to where it goes on.

/** `go`: metres a second along x and z since `hit`, from there. */
export interface Thrown { hit: number; from: V3; go: readonly [x: number, z: number] | null; face: number | null; /** And so fast up. */ up?: number }
export const quiet = (): Thrown => ({ hit: 0, from: [0, 0, 0], go: null, face: null })

/** To this point, and `over` metres above the higher of the two on the way. `face`: which way he looks when he lands; left out, the way he flies. */
export function throwTo(me: Thrown, s: State, to: V3, over: number, face: number | null = null): void {
  const at = s.ride.at
  const top = Math.max(at[1], to[1]) + over
  const time = Math.sqrt((2 * (top - at[1])) / G) + Math.sqrt((2 * (top - to[1])) / G)
  const go = [(to[0] - at[0]) / time, (to[2] - at[2]) / time] as const
  const up = Math.sqrt(2 * G * (top - at[1]))
  throwHim(s, [go[0], up, go[1]], true)
  Object.assign(me, { hit: s.tick, from: at, go, up, face })
}
/** Each tick: whether he is still in the air, where it holds him to his way and turns him. */
export function flies(me: Thrown, s: State): boolean {
  if (!me.go) return false
  const r = s.ride
  if (s.fall || !r.air || s.tick - me.hit > 420) {
    // It takes most of the run out of him.
    if (!s.fall && !r.air) Object.assign(r, { v: r.v * 0.35, side: r.side * 0.35, ...(r.kind === 'wheel' && { help: 70, lean: 0, leanV: 0 }) })
    me.go = null
    return false
  }
  const [gx, gz] = me.go
  r.yaw = wrap(r.yaw + clamp(wrap((me.face ?? Math.atan2(-gz, gx)) - r.yaw), -0.07, 0.07))
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  // No wind and no key takes him from his way, or lays him on his side.
  if (r.kind === 'wheel') Object.assign(r, { lean: r.lean * 0.9, leanV: r.leanV * 0.7 })
  const t = (s.tick - me.hit) * DT
  // Nor from its height: the ride brakes whoever goes up, and off the ox he had come down three metres before the raft (2026-12-31).
  const { up } = me
  r.at = [me.from[0] + gx * t, up === undefined ? r.at[1] : me.from[1] + up * t - (G * t * t) / 2, me.from[2] + gz * t]
  if (up !== undefined) r.vy = up - G * t
  Object.assign(r, { v: gx * c - gz * n, side: gx * n + gz * c })
  return true
}

export interface Spring { id: string; at: V3; r: number; /** How high its edge is. */ high: number; to: V3; over: number; face?: number; bodies?: readonly Body[]
  /** `dip`: how far its skin is pressed down now, 1 to below 0. */
  draw(s: Sink, dip: number, t: number, shot: Shot): void }
/** Low, round and soft: who rolls onto it is thrown. */
export function spring({ id, at, r, high, to, over, face, bodies = [], draw }: Spring): Actor<Thrown> {
  const skin: Body = { shape: 'post', f: { o: [at[0], at[1] + high - 0.2, at[2]], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, half: [r, 0.2, r], floor: 'cloth' }
  return {
    id, at, wakes: 60, seen: 220,
    begin: quiet,
    step(me, s) {
      const ride = s.ride
      if (flies(me, s) || s.fall || s.held || Math.hypot(ride.at[0] - at[0], ride.at[2] - at[2]) > r - 0.4 || ride.at[1] > at[1] + high + 0.3 || ride.at[1] < at[1] + 0.05) return
      throwTo(me, s, to, over, face ?? null)
      say(s, 'boing', 3, ride.at, 0.9)
    },
    body: () => [...bodies, skin],
    draw(me, s, st, shot) {
      const u = (st.tick - me.hit) / 60
      draw(s, me.hit && u < 1.4 ? Math.cos(u * 20) * Math.exp(-u * 3.6) : 0, st.tick / 60, shot)
    },
  }
}
