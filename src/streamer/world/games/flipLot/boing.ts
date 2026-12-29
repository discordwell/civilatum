import { add, dirIn, dot, mul, sub, unit, type Frame } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { angles, CARS, frameOf, G, heart, speedOf } from '../../ride/cars'
import type { Car, Input, State, V3, World } from '../../types'
import { LOT } from './map'

// The bounce, and it is far too high. Whatever comes down hard goes into the floor or the canvas for a moment and comes out
// again, whichever side of it is down. While it is in there the engine leaves it alone (`State.held`).

const DT = 1 / 60
/** What gives how much of a fall back, at the box's 12 and at its 30. */
const GIVES = { canvas: [1.1, 1.41], floor: [0.45, 0.68] } as const
export const DIAL = { low: 12, step: 5, most: 30 } as const
export const gives = (on: 'canvas' | 'floor', dial: number): number => {
  const [a, b] = GIVES[on]
  return a + ((b - a) * (dial - DIAL.low)) / (DIAL.most - DIAL.low)
}
const RULE = {
  /** Slower than this a landing on the floor is an ordinary one. */
  hard: 6,
  /** Never faster up than this: 45 m. */
  most: 38,
  /** The canvas is never quite still. */
  least: 4.5,
  /** Space on the touch. */
  push: 1.2, window: 9,
  /** How deep it goes into the canvas, and how far its own springs give on the floor. */
  sag: 1.55, squat: 0.42,
  /** The canvas sends one on at this speed with W held, and to the side with A and D. */
  on: 13.5, aside: 4.5,
}

export type Down = 'wheels' | 'nose' | 'tail' | 'roof' | 'side'
export interface Press {
  on: 'canvas' | 'floor'
  /** Seconds since the touch, on the way in, and on the way out. */
  t: number
  in: number
  out: number
  /** How deep, and which way is out. */
  deep: number
  n: V3
  /** Its middle when it touched, and how that goes on along the ground. */
  at: V3
  v: V3
  /** How fast it came, and how fast it goes. */
  hard: number
  up: number
  down: Down
  /** Space came on the touch. */
  pushed: boolean
}

/** Which side of it is down, on ground whose way up is `n`. */
export function downSide(f: Frame, n: V3): Down {
  const [x, y] = [dot(n, f.x), dot(n, f.y)]
  if (y > 0.5) return 'wheels'
  if (x < -0.62) return 'nose'
  if (x > 0.62) return 'tail'
  return y < -0.45 ? 'roof' : 'side'
}

/** How far below its middle it reaches, along `n`. */
export function reach(c: Car, f = frameOf(c), n: V3 = [0, 1, 0]): number {
  const k = CARS[c.model]
  let low = 0
  for (const [x, , z] of k.wheels) low = Math.min(low, dot(dirIn(f, [x, -k.heavy, z]), n))
  for (const [x, y, z, r] of k.hull) low = Math.min(low, dot(dirIn(f, [x, y - k.heavy, z]), n) - r)
  return -low
}

export const overCanvas = (x: number, z: number, more = 0): boolean =>
  Math.abs(x - LOT.canvas.x) < LOT.canvas.hx + more && Math.abs(z - LOT.canvas.z) < LOT.canvas.hz + more

/** What is under a point that comes down there: the canvas, or the ground. */
export function floorUnder(w: World, x: number, y: number, z: number): { on: 'canvas' | 'floor'; y: number; n: V3 } | null {
  const g = w.solid.under(x, y, z)
  if (overCanvas(x, z) && y > LOT.canvas.y - 1 && (!g || g.y < LOT.canvas.y)) return { on: 'canvas', y: LOT.canvas.y, n: [0, 1, 0] }
  return g ? { on: 'floor', y: g.y, n: g.n } : null
}

/** Where the way along the ground goes on, out of the canvas or off the floor. */
function onward(on: 'canvas' | 'floor', at: V3, v: V3, up: number, key: Input, g: number): V3 {
  if (on === 'floor') return mul(v, 0.92)
  const drive = key.drive ?? 0, lean = key.lean ?? 0
  const fast = Math.hypot(v[0], v[2])
  const way: V3 = fast > 1 ? [v[0] / fast, 0, v[2] / fast] : [1, 0, 0]
  const right: V3 = [-way[2], 0, way[0]]
  if (drive > 0) return add(mul(way, Math.max(fast, RULE.on)), right, lean * RULE.aside)
  if (drive < 0 || lean) return add(mul(way, fast * (drive < 0 ? 0.35 : 0.67)), right, lean * RULE.aside)
  // Nobody presses anything: he comes down again nearer to its middle than he would have.
  const time = (2 * up) / g
  const aim = (p: number, d: number, mid: number, half: number) => (mid + clamp((p + d * 0.67 * time - mid) * 0.5, -half * 0.6, half * 0.6) - p) / time
  const { canvas } = LOT
  return [aim(at[0], v[0], canvas.x, canvas.hx), 0, aim(at[2], v[2], canvas.z, canvas.hz)]
}

/** A middle at `at`, `low` above its lowest point, comes down at `v`: the press that begins in this tick, or null. */
export function meets(w: World, at: V3, v: V3, low: (n: V3) => number, f: Frame | null, key: Input, dial: number, g = G): Press | null {
  if (v[1] > 0) return null
  const next = add(at, v, DT)
  const on = floorUnder(w, next[0], at[1] + 0.5, next[2])
  if (!on) return null
  const hard = -dot(v, on.n)
  if (next[1] - on.y > low(on.n) / Math.max(0.5, on.n[1])) return null
  if (on.on === 'floor' && hard < RULE.hard) return null
  const canvas = on.on === 'canvas'
  const up = Math.min(RULE.most, Math.max(canvas ? RULE.least : 0, hard * gives(on.on, dial)))
  const deep = canvas ? Math.min(RULE.sag, 0.35 + hard * 0.085) : RULE.squat * clamp(hard / 16, 0.35, 1)
  // It comes in as fast as it was, and goes out as fast as it will be: a quarter of a swing each.
  const quarter = (speed: number, least: number, most: number) => clamp((deep / Math.max(speed, 1)) * (Math.PI / 2), least, most)
  const along = add(v, on.n, hard)
  return {
    on: on.on, t: 0, in: quarter(hard, 0.05, 0.2), out: quarter(up, 0.05, canvas ? 0.24 : 0.12), deep, n: on.n, at,
    v: onward(on.on, at, along, up, key, g), hard, up, down: f ? downSide(f, on.n) : 'wheels', pushed: false,
  }
}

/** How deep in it is now: 0 at the touch, `deep` in the middle, 0 when it leaves. */
export const sunk = (p: Press): number => (p.t < p.in ? Math.sin((p.t / p.in) * (Math.PI / 2)) : Math.cos(clamp((p.t - p.in) / p.out) * (Math.PI / 2))) * p.deep

/** One tick in there. True when it leaves. `jump`: Space went up or down in this tick. */
export function presses(p: Press, jump: boolean): boolean {
  p.t += DT
  if (jump && !p.pushed && p.t < p.in + p.out) {
    p.pushed = true
    p.up = Math.min(RULE.most, p.up * RULE.push)
  }
  return p.t >= p.in + p.out
}

/** The car while it is pressed: its middle where it is, its springs down, and on its wheels it lies as the ground does. */
export function pressCar(p: Press, c: Car, f: Frame): void {
  const k = CARS[c.model]
  const mid = add(add(p.at, p.v, p.t), p.n, -sunk(p))
  if (p.down === 'wheels') {
    const y = unit(add(f.y, sub(p.n, f.y), 0.3))
    const x = unit(add(f.x, y, -dot(f.x, y)))
    f = { ...f, y, x, z: [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]] }
  }
  Object.assign(c, angles(f, null))
  const now = frameOf(c)
  c.at = add(mid, now.y, -k.heavy)
  const how = sunk(p) / p.deep
  for (const o of c.wheels) o.press = p.down === 'wheels' ? clamp(0.4 + how * 0.7) : o.press * 0.8
  c.dent = Math.max(c.dent, how * clamp(p.hard / 26))
}

/** Out again: from here on the engine has it. */
export function release(p: Press, c: Car): void {
  const v = add(p.v, p.n, p.up)
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw)
  c.v = v[0] * cy - v[2] * sy
  c.side = v[0] * sy + v[2] * cy
  c.vy = v[1]
  c.air = 7
  c.kept = [0, 0]
  c.crouch = 0
  c.over = 0
  // Off its nose it goes on over, off its tail back.
  const spin = p.down === 'nose' ? 3 : p.down === 'tail' ? -3 : 0
  c.spin = [0, 0, spin]
}

/** Before the engine's tick: does the car touch down hard in it? */
export function touchDown(w: World, s: State, c: Car, key: Input, dial: number): Press | null {
  if (c.air < 3) return null
  const f = frameOf(c)
  return meets(w, heart(c), speedOf(c), (n) => reach(c, f, n), f, key, dial)
}
