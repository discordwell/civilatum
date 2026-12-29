import { add, cross, dirIn, dot, sub, unit, type Frame } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { givesAt, inCanvas, TOP } from '../../places/flips/canvas'
import { angles, CARS, frameOf, heart, speedOf } from '../../ride/cars'
import type { Car, State, V3, World } from '../../types'

// The floor throws one back too, and that is far too much as well. Whatever comes down hard goes down on its springs for a
// moment and up again. While it does the engine leaves the car alone (`State.held`). The canvas is the park's own.

const DT = 1 / 60
/** Slower than this a landing is an ordinary one, m/s. How far it goes down, at most. */
const HARD = 6, SQUAT = 0.45

/** Which side of the car is down. */
export type Down = 'wheels' | 'nose' | 'tail' | 'roof' | 'side'
export interface Press {
  /** Seconds since it touched, on the way down and on the way up. */
  t: number
  in: number
  out: number
  deep: number
  /** Which way is out; its middle when it touched, and how that goes on along the ground. */
  n: V3
  at: V3
  v: V3
  hard: number
  up: number
  down: Down
}

export function downSide(f: Frame, n: V3): Down {
  const [x, y] = [dot(n, f.x), dot(n, f.y)]
  if (y > 0.5) return 'wheels'
  if (x < -0.62) return 'nose'
  if (x > 0.62) return 'tail'
  return y < -0.45 ? 'roof' : 'side'
}

/** How far below its middle it reaches, along `n`. */
function reach(c: Car, f: Frame, n: V3): number {
  const k = CARS[c.model]
  let low = 0
  for (const [x, , z] of k.wheels) low = Math.min(low, dot(dirIn(f, [x, -k.heavy, z]), n))
  for (const [x, y, z, r] of k.hull) low = Math.min(low, dot(dirIn(f, [x, y - k.heavy, z]), n) - r)
  return -low
}

/** Before the engine's tick: does the car come down hard on the floor in it? */
export function touchDown(w: World, s: State, c: Car, dial: number): Press | null {
  if (c.air < 3) return null
  const v = speedOf(c), at = heart(c)
  if (v[1] > 0) return null
  const next = add(at, v, DT)
  if (inCanvas(next[0], next[2], 1) && at[1] > TOP - 1) return null
  const g = w.solid.under(next[0], at[1] + 0.5, next[2])
  if (!g) return null
  const hard = -dot(v, g.n)
  if (hard < HARD) return null
  const f = frameOf(c)
  if ((next[1] - g.y) * g.n[1] > reach(c, f, g.n)) return null
  const up = Math.min(38, hard * givesAt(dial).floor)
  const deep = SQUAT * clamp(hard / 16, 0.35, 1)
  const quarter = (speed: number) => clamp((deep / Math.max(speed, 1)) * (Math.PI / 2), 0.05, 0.12)
  const along = add(v, g.n, hard)
  return { t: 0, in: quarter(hard), out: quarter(up), deep, n: g.n, at, v: [along[0] * 0.92, along[1] * 0.92, along[2] * 0.92], hard, up, down: downSide(f, g.n) }
}

const sunk = (p: Press): number =>
  (p.t < p.in ? Math.sin((p.t / p.in) * (Math.PI / 2)) : Math.cos(clamp((p.t - p.in) / p.out) * (Math.PI / 2))) * p.deep

/** One tick of it. True when it leaves the floor again, and the engine has it back. */
export function pressed(p: Press, c: Car): boolean {
  p.t += DT
  const k = CARS[c.model]
  let f = frameOf(c)
  if (p.down === 'wheels') {
    // It comes to lie as the ground does.
    const y = unit(add(f.y, sub(p.n, f.y), 0.3))
    const x = unit(add(f.x, y, -dot(f.x, y)))
    f = { ...f, y, x, z: cross(x, y) }
  }
  Object.assign(c, angles(f, null))
  const now = frameOf(c)
  c.at = add(add(add(p.at, p.v, p.t), p.n, -sunk(p)), now.y, -k.heavy)
  const how = sunk(p) / p.deep
  for (const o of c.wheels) o.press = p.down === 'wheels' ? clamp(0.4 + how * 0.7) : o.press * 0.8
  c.dent = Math.max(c.dent, how * clamp(p.hard / 26))
  if (p.t < p.in + p.out) return false
  const v = add(p.v, p.n, p.up)
  const [cy, sy] = [Math.cos(c.yaw), Math.sin(c.yaw)]
  // Off its nose it goes on over, off its tail back.
  Object.assign(c, { v: v[0] * cy - v[2] * sy, side: v[0] * sy + v[2] * cy, vy: v[1], air: 7, held: [0, 0], crouch: 0, over: 0, trick: [0, 0],
    spin: [0, 0, p.down === 'nose' ? 3 : p.down === 'tail' ? -3 : 0] })
  return true
}
