import type { Input, Rail, State, V3, Wheel, World } from '../types'
import type { Near } from './bodies'
import { beginFall } from './fall'
import { say } from './moments'
import { DRIVE, DT, G, clamp, wrap } from './tuning'
import { add, cross, dot, mul, unit } from './turns'

// A line one is led along: he gets on at its beginning, and it lets him go at its end, with the speed he has.

const T = {
  /** Seconds after getting off one before he can get on it again. */
  again: 1.2,
  /** Metres between two points of the smooth line. */
  fine: 0.5,
  drag: 0.12,
  /** Upside down and slower than this he drops off. */
  sticks: 3.2,
  /** Seconds the fuse burns. */
  fuse: 0.9,
  /** A wire: how it leans him, rights him, and lets him go. */
  edge: 0.5,
  right: 7,
  sway: 0.7,
  /** Rolling, a wire of `keen` 1 no longer rights him but tips him; a key pulls this hard against it. */
  tips: 1.9,
  pull: 3.4,
}

export interface Line { at: Float32Array; up: Float32Array; n: number; long: number; step: number }
const lines = new WeakMap<Rail, Line>()

/** The smooth line through a rail's points, every half metre of it. */
export function lineOf(r: Rail): Line {
  let l = lines.get(r)
  if (l) return l
  const p = r.points
  const get = (a: readonly V3[], i: number): V3 => a[Math.min(a.length - 1, Math.max(0, i))]!
  const smooth = (a: readonly V3[], i: number, u: number, k: number): number => {
    const [p0, p1, p2, p3] = [get(a, i - 1)[k]!, get(a, i)[k]!, get(a, i + 1)[k]!, get(a, i + 2)[k]!]
    return p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)))
  }
  // Densely first, then at even steps.
  const dense: { at: V3; up: V3; d: number }[] = []
  let d = 0
  const straight = r.kind === 'wire' && p.length === 2
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 24; k++) push(i, k / 24)
  push(p.length - 2, 1)
  function push(i: number, u: number): void {
    const at: V3 = straight ? [0, 1, 2].map((k) => p[0]![k]! + (p[1]![k]! - p[0]![k]!) * u) as unknown as V3
      : [smooth(p, i, u, 0), smooth(p, i, u, 1), smooth(p, i, u, 2)]
    const up: V3 = r.ups ? unit([smooth(r.ups, i, u, 0), smooth(r.ups, i, u, 1), smooth(r.ups, i, u, 2)]) : [0, 1, 0]
    const last = dense.at(-1)
    if (last) d += Math.hypot(at[0] - last.at[0], at[1] - last.at[1], at[2] - last.at[2])
    dense.push({ at, up, d })
  }
  const n = Math.max(2, Math.round(d / T.fine) + 1)
  const step = d / (n - 1)
  l = { at: new Float32Array(n * 3), up: new Float32Array(n * 3), n, long: d, step }
  for (let i = 0, j = 0; i < n; i++) {
    while (j < dense.length - 2 && dense[j + 1]!.d < i * step) j++
    const [a, b] = [dense[j]!, dense[j + 1]!]
    const u = clamp((i * step - a.d) / (b.d - a.d || 1))
    for (let k = 0; k < 3; k++) {
      l.at[i * 3 + k] = a.at[k]! + (b.at[k]! - a.at[k]!) * u
      l.up[i * 3 + k] = a.up[k]! + (b.up[k]! - a.up[k]!) * u
    }
  }
  lines.set(r, l)
  return l
}

/** A point of it: where, which way it goes, and which way is up. */
export function onLine(l: Line, d: number): { at: V3; go: V3; up: V3 } {
  const f = clamp(d / l.step, 0, l.n - 1.0001)
  const i = Math.floor(f)
  const u = f - i
  const mix = (a: Float32Array, j: number, k: number, v: number): number => a[j * 3 + k]! + (a[j * 3 + 3 + k]! - a[j * 3 + k]!) * v
  const at: V3 = [mix(l.at, i, 0, u), mix(l.at, i, 1, u), mix(l.at, i, 2, u)]
  // The way it goes changes smoothly too: between the middles of its pieces.
  const way = (j: number): V3 => {
    const q = clamp(j, 0, l.n - 2)
    return [l.at[q * 3 + 3]! - l.at[q * 3]!, l.at[q * 3 + 4]! - l.at[q * 3 + 1]!, l.at[q * 3 + 5]! - l.at[q * 3 + 2]!]
  }
  const g = u - 0.5
  const [a, b, v] = g < 0 ? [way(i - 1), way(i), g + 1] : [way(i), way(i + 1), g]
  const go = unit([a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v])
  let up: V3 = [mix(l.up, i, 0, u), mix(l.up, i, 1, u), mix(l.up, i, 2, u)]
  up = unit([up[0] - go[0] * dot(up, go), up[1] - go[1] * dot(up, go), up[2] - go[2] * dot(up, go)])
  return { at, go, up }
}

/** The middle of a line: what one looks at while he goes round a loop. */
export function middleOf(l: Line): V3 {
  const sum = [0, 0, 0]
  for (let i = 0; i < l.n * 3; i++) sum[i % 3]! += l.at[i]!
  return [sum[0]! / l.n, sum[1]! / l.n, sum[2]! / l.n]
}

export const railOf = (w: World, id: string): Rail | undefined => w.rails.find((r) => r.id === id)

/** Puts him on a rail at once, wherever he is: for a door in a storm, or a hand that lifts him. */
export function board(w: World, s: State, id: string, v = 6, back = false): void {
  const r = railOf(w, id)
  if (!r) return
  const l = lineOf(r)
  const p = onLine(l, back ? l.long : 0).at
  const { at } = s.ride
  s.fall = null
  s.rail = { id, along: back ? l.long : 0, v, back, since: s.tick, off: [at[0] - p[0], at[1] - p[1], at[2] - p[2]] }
  say(s, 'rail', 3, at, 1, id)
}

/** Is he at the beginning of one, and going its way? Cars ask too. */
export function mount(w: World, s: State, ride: { at: V3; yaw: number; v: number; vy: number }): boolean {
  for (const r of w.rails) {
    const l = lineOf(r)
    for (const back of r.both ? [false, true] : [false]) {
      const o = back ? (l.n - 1) * 3 : 0
      const [dx, dy, dz] = [ride.at[0] - l.at[o]!, ride.at[1] - l.at[o + 1]!, ride.at[2] - l.at[o + 2]!]
      if (dx * dx + dz * dz > r.reach * r.reach || Math.abs(dy) > Math.max(1.2, r.reach)) continue
      const e = onLine(l, back ? l.long : 0)
      const go = back ? mul(e.go, -1) : e.go
      const v: V3 = [Math.cos(ride.yaw) * ride.v, ride.vy, -Math.sin(ride.yaw) * ride.v]
      const flat = Math.hypot(go[0], go[2])
      const toward = flat > 0.2 ? (v[0] * go[0] + v[2] * go[2]) / flat : Math.abs(ride.v)
      if (toward < (r.speed ?? 0.6)) continue
      if (s.moments.some((m) => m.kind === 'off' && m.what === r.id && s.tick - m.tick < T.again / DT)) continue
      s.rail = { id: r.id, along: back ? l.long : 0, v: Math.max(toward, 1), back, since: s.tick, off: [dx, dy, dz] }
      say(s, 'rail', r.kind === 'wire' ? 1 : 3, ride.at, 1, r.id)
      return true
    }
  }
  return false
}

export function stepRail(w: World, s: State, key: Required<Input>, _near: readonly Near[]): void {
  const on = s.rail!
  const r = railOf(w, on.id)
  const ride = s.ride
  if (!r) {
    s.rail = null
    return
  }
  const l = lineOf(r)
  const p = onLine(l, on.along)
  const go = on.back ? mul(p.go, -1) : p.go
  const wheel = ride.kind === 'wheel' ? ride : null
  const waits = r.kind === 'cannon' && s.tick - on.since < T.fuse / DT
  if (waits) on.v = 0
  else if (r.push !== undefined) on.v += (r.push - on.v) * (r.kind === 'cannon' ? 9 : 2.6) * DT
  else {
    on.v -= (G * go[1] * 0.92 + T.drag * on.v * (r.kind === 'wire' ? 3 : 1)) * DT
    if (r.kind === 'wire' || Math.abs(go[1]) < 0.3) {
      const top = r.kind === 'wire' ? 5 : DRIVE.top
      if (key.drive > 0) on.v += DRIVE.push * 0.8 * Math.max(0, 1 - on.v / top) * DT
      else if (key.drive < 0) on.v -= DRIVE.brake * DT
      else if (r.kind === 'wire') on.v -= Math.sign(on.v) * Math.min(Math.abs(on.v), 2.4 * DT)
    } else if (key.drive > 0) on.v += 2.5 * DT
  }
  const bend = curve(l, on.along, on.back)
  if (wheel && steer(s, wheel, r, on.v, key, bend)) {
    off(s, r, go)
    return beginFall(w, s, 'drop')
  }
  // In a lift he stands, and hangs from nothing.
  if (r.kind !== 'lift' && p.up[1] < 0.1 && on.v < T.sticks) {
    off(s, r, go)
    if (wheel) beginFall(w, s, 'drop')
    return
  }
  on.along += on.v * (on.back ? -1 : 1) * DT
  if (on.along >= l.long || on.along <= 0) {
    // Backwards off a line he has just begun is off it too.
    const out = (on.along <= 0) === on.back
    on.along = clamp(on.along, 0, l.long)
    place(r, ride, onLine(l, on.along), on)
    return off(s, r, out ? go : mul(go, 1))
  }
  on.off = mul(on.off, Math.exp(-DT * 7))
  if (r.wide) {
    // He steers, and a bend carries him outwards.
    const to = clamp(key.lean - on.v * on.v * bend * 0.05, -1, 1) * r.wide
    on.aside = (on.aside ?? 0) + (to - (on.aside ?? 0)) * (1 - Math.exp(-DT * 2.4))
  }
  place(r, ride, onLine(l, on.along), on)
  if (wheel) {
    // It turns as far as it rolls over what carries it: on the hoist up to the roof the print had gone round fifteen times on the same board (two art directors, 2027-01-02). The island has it as it was.
    wheel.turn += w.map.round ? (on.v * levelOf(r, p.go) * DT) / wheel.radius : on.v * DT
    wheel.v = on.v
    wheel.vy = 0
    wheel.floor = r.floor ?? (r.kind === 'slide' || r.kind === 'loop' ? 'road' : 'metal')
  } else if (ride.kind === 'car') {
    ride.v = on.v
    ride.roll *= 0.9
    for (const each of ride.wheels) {
      each.press += (0.6 - each.press) * 0.2
      each.turn += on.v * DT * 1.8
    }
  }
}

/** How much of its way he rolls there, 0 to 1: in a lift only what is level of it, for the rest he is carried. */
const levelOf = (r: Rail, go: V3): number => (r.kind === 'lift' ? Math.hypot(go[0], go[2]) : 1)
/** So fast the wheel rolls under him, in metres a second, whatever carries him. */
export function rollsAt(w: World, s: State, wheel: Wheel): number {
  const r = s.rail && railOf(w, s.rail.id)
  return r ? wheel.v * levelOf(r, onLine(lineOf(r), s.rail!.along).go) : wheel.v
}
/** Is he carried up or down by something that he stands on? */
export const lifted = (w: World, s: State): boolean => !!s.rail && railOf(w, s.rail.id)?.kind === 'lift'

/** How sharply it bends to the right there, one over the radius. */
function curve(l: Line, d: number, back: boolean): number {
  const [a, b] = [onLine(l, d - 1).go, onLine(l, d + 1)]
  const right = cross(a, b.up)
  return (dot(b.go, right) / 2) * (back ? -1 : 1)
}

/** How he keeps his feet on it. True when he does not. */
function steer(s: State, r: Wheel, rail: Rail, v: number, key: Required<Input>, bend: number): boolean {
  r.shift += (key.lean - r.shift) * 0.15
  const keen = rail.keen ?? (rail.kind === 'wire' ? 0.6 : 0)
  if (!keen) {
    const want = clamp((v * v * bend) / G, -0.9, 0.9) + r.shift * (rail.wide ? 0.34 : 0.18)
    r.leanV += ((want - r.lean) * 40 - 8 * r.leanV) * DT
    r.lean += r.leanV * DT
    r.danger = 0
    return false
  }
  const right = T.right * (1 - 0.4 * keen)
  const far = Math.abs(r.lean) / T.edge
  const t = s.tick * DT + (s.seed % 61)
  const alone = Math.abs(key.lean) < 0.1
  // The faster he goes the more the wire swings; standing still he can always catch himself.
  const pace = clamp(Math.abs(v) / 3.5)
  let push = -right * r.lean * (1 - Math.min(1, far * far) * (1 - keen)) * (1 - T.tips * keen * pace) + r.shift * T.pull
  push += keen * T.sway * clamp(Math.abs(v) / 3, 0, 1.4) * (Math.sin(t * 1.5) * 0.7 + Math.sin(t * 2.7) * 0.5)
  if (alone && key.drive === 0) push -= 7 * r.lean
  r.leanV += (push - 3 * r.leanV) * DT
  r.leanV = clamp(r.leanV, -1.1, 1.1)
  r.lean += r.leanV * DT
  r.danger = clamp((far - 0.8) / 0.9)
  if (!r.trouble && far > 0.85) {
    r.trouble = s.tick
    say(s, 'wobble', 1, r.at, 1)
  } else if (r.trouble && far < 0.5) {
    r.trouble = 0
    say(s, 'save', 3, r.at, 0.7)
  }
  return far > 1.9
}

/** Sets a ride on the line: over the top of a loop its nose stays where it was, and it hangs from its wheels. In a lift he stands, the steeper it goes the more upright, and turns to where it lets him out. */
function place(r: Rail, ride: State['ride'], p: { at: V3; go: V3; up: V3 }, on: NonNullable<State['rail']>): void {
  const go = on.back ? mul(p.go, -1) : p.go
  // How level it goes there, 0 for straight up.
  const level = r.kind === 'lift' ? clamp((Math.hypot(go[0], go[2]) - 0.5) / 0.35) : 1
  if (level < 1) {
    const [a, b] = on.back ? [r.points.at(-1)!, r.points[0]!] : [r.points[0]!, r.points.at(-1)!]
    ride.yaw = wrap(ride.yaw + clamp(wrap(Math.atan2(a[2] - b[2], b[0] - a[0]) - ride.yaw), -0.5, 0.5) * 0.12)
    ride.at = add(p.at, on.off)
    if (ride.kind === 'wheel') ride.up = unit([p.up[0] * level, p.up[1] * level + 1 - level, p.up[2] * level])
    ride.air = 0
    return
  }
  const right = cross(go, p.up)
  ride.yaw = Math.atan2(right[0], right[2])
  ride.at = add(add(p.at, on.off), right, on.aside ?? 0)
  if (ride.kind === 'wheel') ride.up = p.up
  else ride.pitch = Math.atan2(go[1], Math.hypot(go[0], go[2]) * (p.up[1] < 0 ? -1 : 1))
  ride.air = 0
}

function off(s: State, r: Rail, go: V3): void {
  const { v } = s.rail!
  const ride = s.ride
  s.rail = null
  const flat = Math.hypot(go[0], go[2])
  ride.v = flat * v
  ride.vy = go[1] * v
  ride.air = Math.abs(go[1]) > 0.12 || r.kind === 'cannon' ? 14 : 1
  if (ride.kind === 'wheel') {
    ride.up = [0, 1, 0]
    ride.help = 40
    ride.lean *= 0.5
    ride.trouble = 0
  } else ride.pitch = Math.atan2(go[1], flat)
  say(s, 'off', r.kind === 'cannon' ? 4 : 1, ride.at, clamp(Math.abs(v) / 18), r.id)
}
