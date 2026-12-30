<<<<<<< HEAD
import { add, cross, FLOATS, mix3, mul, Sink, stamp, turned, unit } from '../../../deadwatch/ending/mesh'
import { paperBall } from '../../../roll/props'
=======
import { add, cross, mix3, mul, type Sink, unit } from '../../../deadwatch/ending/mesh'
import { paper } from '../../cast/figures'
>>>>>>> boat/beat-odd~1
import { say } from '../../ride'
import { STUFF, type Frame, type State, type V3, type Way, type Wheel, type World } from '../../types'

// A ball of crumpled paper, higher than he is. It rolls, and whoever stands in its way goes round with it once and is left
// lying on the road like a sticker.

export const BALL = 2.2
/** Ticks he sticks to it, and until he pops up again; and that when it has left him where he was. */
const STUCK = 62, FLAT = 140, SOON = 105
/** Once round with it, in metres. */
export const ROUND = 2 * Math.PI * BALL + 0.4
/** Where on it he sticks at first, from its top forward; and how far it rolls until he is under it. */
const FRONT = Math.PI * 0.62, UNDER = (Math.PI - FRONT) * BALL
/** Ticks he sails down, where it had him high up. */
const SAILS = 34

/** With its middle in the frame's origin; `size` 1 is as it is thrown. */
<<<<<<< HEAD
export function crumpled(s: Sink, f: Frame, size = 1): void {
  if (!made) {
    const part = new Sink()
    paperBall(part, undefined, 3, 10)
    // Only the unprinted facets are white. Keep the ruled corner and its dog-ear.
    // Store the position on each facet once, in the two spare colour channels of white paper.
    const d = part.data
    for (let i = 0; i < part.n; i += FLOATS) {
      if (d[i + 9] !== STUFF.crumple) continue
      const [x, y, z] = [Math.abs(d[i + 3]), Math.abs(d[i + 4]), Math.abs(d[i + 5])]
      d[i + 6] = d[i + (x > Math.max(y, z) ? 2 : 0)] * BALL
      d[i + 7] = d[i + (y >= Math.max(x, z) ? 2 : 1)] * BALL
      d[i + 8] = -1
    }
    stamp(made = new Sink(), part, turned([0, -0.87 * BALL * 1.08, 0], 0), BALL * 1.08)
  }
  stamp(s, made, f, size)
}
=======
export const crumpled = (s: Sink, f: Frame, size = 1): void => paper(s, f, BALL * 1.1 * size)
>>>>>>> boat/beat-odd~1
/** Rolled so far along `go`, about its middle at `o`. */
export function rolled(o: V3, go: V3, far: number): Frame {
  const ahead = unit([go[0], 0, go[2]])
  const side = cross(ahead, [0, 1, 0])
  const [c, d] = [Math.cos(far / BALL), Math.sin(far / BALL)]
  return { o, x: add(mul(ahead, c), [0, -1, 0], d), y: add(mul(ahead, d), [0, 1, 0], c), z: side }
}

// ---- a line one can roll along, in metres

export interface Track { at: readonly V3[]; far: readonly number[]; long: number }
const tracks = new WeakMap<Way, Track>()
export function trackOf(w: Way): Track {
  let t = tracks.get(w)
  if (!t) {
    const far = [0]
    for (let i = 1; i < w.points.length; i++) far.push(far[i - 1]! + Math.hypot(...[0, 1, 2].map((k) => w.points[i]![k]! - w.points[i - 1]![k]!)))
    tracks.set(w, t = { at: w.points, far, long: far.at(-1)! })
  }
  return t
}
export function onTrack(t: Track, d: number, right = 0): { at: V3; go: V3 } {
  let [a, b] = [0, t.far.length - 1]
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (t.far[m]! <= d) a = m
    else b = m
  }
  const [p, q] = [t.at[a]!, t.at[b]!]
  const u = Math.max(-0.5, Math.min(1.5, (d - t.far[a]!) / (t.far[b]! - t.far[a]! || 1)))
  const go = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]])
  return { at: [p[0] + (q[0] - p[0]) * u - go[2] * right, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u + go[0] * right], go }
}

// ---- flat

/** Whoever has rolled over him, how, and since when: plain JSON, kept by the ball that did it. `bed`: it leaves him behind the first time he is under it, and he lies there
 * (way/bed.ts). `off`: since when it has. */
export interface Pressed { tick: number; from: V3; go: V3; yaw: number; bed?: V3 | null; off?: number }

/** Does a ball at `o` that comes at `v` metres a second along `go` run into him? Then `who` has him from this tick on, until `flat` lets him go. */
export function meets(s: State, o: V3, go: V3, v: number, who: string): Pressed | null {
  if (v < 4.5 || s.held || s.rail || s.fall || s.ride.kind !== 'wheel') return null
  const { at } = s.ride
  const [dx, dy, dz] = [at[0] - o[0], at[1] + 1.2 - o[1], at[2] - o[2]]
  if (Math.abs(dy) > 2.6 || Math.hypot(dx, dz) > BALL + 0.76 || dx * go[0] + dz * go[2] < -1.6) return null
  s.held = who
  say(s, 'flat', 4, at)
  Object.assign(s.ride, { v: 0, side: 0, vy: 0, lean: 0, leanV: 0, crouch: 0, air: 0, wait: null, trouble: 0, danger: 0 })
  return { tick: s.tick, from: at, go, yaw: s.ride.yaw }
}

/**
 * One tick of it: he goes round with the ball at `o`, which has rolled `far` metres since; then he lies there, flat, and pops up
 * again. True when it is over.
 */
export function flat(p: Pressed, s: State, w: World, o: V3, go: V3, far: number): boolean {
  const age = s.tick - p.tick
  const lasts = p.bed ? SOON : FLAT
  const r = s.ride as Wheel
  s.act = { kind: 'sticker', tick: p.tick, what: String(lasts) }
  r.yaw = p.yaw
  if (p.off === undefined && (age > STUCK || far >= (p.bed ? UNDER : ROUND))) p.off = s.tick
  if (p.off === undefined) {
    // On its skin: down its front, under it, up its back, and round to the front again.
    const a = FRONT + far / BALL
    const ahead = unit([go[0], 0, go[2]])
    const out = add(mul(ahead, Math.sin(a)), [0, 1, 0], Math.cos(a))
    r.at = add(o, out, BALL * 1.02)
    r.up = out
    r.air = 1
    p.from = [o[0], o[1] - BALL, o[2]]
  } else {
    const g = p.bed ? null : w.solid.under(p.from[0], p.from[1] + 2, p.from[2])
    const lies: V3 = p.bed ?? [p.from[0], g?.y ?? p.from[1], p.from[2]]
    // Where it had him in the air he comes down as a sheet of paper does, from side to side.
    const drop = Math.max(0, p.from[1] - lies[1])
    const u = Math.min(1, (s.tick - p.off) / (SAILS * Math.min(1, drop / 2.5) || 1))
    const sways = Math.sin(u * 9) * (1 - u) * Math.min(1, drop / 2)
    const side = cross(unit([go[0], 0, go[2]]), [0, 1, 0])
    r.at = add(mix3(p.from, lies, u), side, sways * 0.9)
    r.up = unit(add(g?.n ?? [0, 1, 0], side, -sways * 0.7))
    r.air = 0
  }
  if (age < lasts) return false
  s.held = null
  s.act = null
  r.vy = 5
  r.air = 8
  r.yaw = p.yaw
  r.help = 60
  say(s, 'pop', 3, r.at)
  return true
}
