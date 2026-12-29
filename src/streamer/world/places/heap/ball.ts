import { add, cross, mul, Sink, stamp, turned, unit } from '../../../deadwatch/ending/mesh'
import { paperBall } from '../../../roll/props'
import { say } from '../../ride'
import type { Frame, State, V3, Way, Wheel, World } from '../../types'

// A ball of crumpled paper, higher than he is. It rolls, and whoever stands in its way goes round with it once and is left
// lying on the road like a sticker.

export const BALL = 2.2
/** Ticks he sticks to it, and until he pops up again. */
const STUCK = 62, FLAT = 140

let made: Sink | null = null
/** With its middle in the frame's origin; `size` 1 is as it is thrown. */
export function crumpled(s: Sink, f: Frame, size = 1): void {
  if (!made) {
    const part = new Sink()
    paperBall(part, undefined, 3)
    stamp(made = new Sink(), part, turned([0, -0.87 * BALL * 1.08, 0], 0), BALL * 1.08)
  }
  stamp(s, made, f, size)
}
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
/** How far along it a point is, and how far to the right of it; looked for from `near` on, or all along. */
export function beside(t: Track, [x, , z]: V3): { d: number; right: number } {
  let best = { d: 0, right: Infinity }
  for (let i = 1; i < t.at.length; i++) {
    const [p, q] = [t.at[i - 1]!, t.at[i]!]
    const [dx, dz] = [q[0] - p[0], q[2] - p[2]]
    const l = dx * dx + dz * dz || 1
    const u = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[2]) * dz) / l))
    const [ex, ez] = [x - p[0] - dx * u, z - p[2] - dz * u]
    const off = Math.hypot(ex, ez)
    if (off < Math.abs(best.right)) best = { d: t.far[i - 1]! + (t.far[i]! - t.far[i - 1]!) * u, right: Math.sign(dx * ez - dz * ex) * off }
  }
  return best
}

// ---- flat

/** Whoever has rolled over him, how, and since when: plain JSON, kept by the ball that did it. */
export interface Pressed { tick: number; from: V3; go: V3; yaw: number; on: number }

/** Does a ball at `o` that comes at `v` metres a second along `go` run into him? */
export function meets(s: State, o: V3, go: V3, v: number): Pressed | null {
  if (v < 4.5 || s.held || s.rail || s.fall || s.ride.kind !== 'wheel') return null
  const { at } = s.ride
  const [dx, dy, dz] = [at[0] - o[0], at[1] + 1.2 - o[1], at[2] - o[2]]
  if (Math.abs(dy) > 2.6 || Math.hypot(dx, dz) > BALL + 0.76 || dx * go[0] + dz * go[2] < -1.6) return null
  return { tick: s.tick, from: at, go, yaw: s.ride.yaw, on: Math.hypot(dx, dz) }
}

/**
 * One tick of it: he goes round with the ball at `o`, which has rolled `far` metres since; then he lies there, flat, and pops up
 * again. True when it is over.
 */
export function flat(p: Pressed, s: State, w: World, o: V3, go: V3, far: number, who: string): boolean {
  const age = s.tick - p.tick
  const r = s.ride as Wheel
  if (age === 0) {
    s.held = who
    say(s, 'flat', 4, r.at)
    Object.assign(r, { v: 0, side: 0, vy: 0, lean: 0, leanV: 0, crouch: 0, air: 0, wait: null, trouble: 0, danger: 0 })
  }
  s.act = { kind: 'flat', tick: p.tick, what: String(FLAT) }
  if (age <= STUCK && far < 2 * Math.PI * BALL + 0.4) {
    // On its skin: down its front, under it, up its back, and round to the front again.
    const a = Math.PI * 0.62 + far / BALL
    const ahead = unit([go[0], 0, go[2]])
    const out = add(mul(ahead, Math.sin(a)), [0, 1, 0], Math.cos(a))
    r.at = add(o, out, BALL * 1.02)
    r.up = out
    r.yaw = Math.atan2(-ahead[2], ahead[0])
    r.air = 1
    p.from = [o[0], o[1] - BALL, o[2]]
  } else {
    const g = w.solid.under(p.from[0], p.from[1] + 2, p.from[2])
    r.at = [p.from[0], g?.y ?? p.from[1], p.from[2]]
    r.up = g?.n ?? [0, 1, 0]
    r.air = 0
    p.on = 0
  }
  if (age < FLAT) return false
  s.held = null
  s.act = null
  r.vy = 5
  r.air = 8
  r.yaw = p.yaw
  r.help = 60
  say(s, 'pop', 3, r.at)
  return true
}
