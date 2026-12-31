import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import type { Eye, Prop, State, V3, World } from '../types'
import { along } from './frame'

// What grows out of his head, or runs into his nose: a post, a pole, the edge of a gate, seen right behind him. The eye asks, and goes a few degrees round him if there is something (ride/eye.ts).

/** The parts of the picture that have to be free of them, in parts of its height: from where his cheek ends when he looks at us to so far before his nose, and a little more, for he bends to and fro as he pedals; and over his helmet, so far to either side. From so low to so high. */
const NOSE = { back: 0.05, wide: 0.08, low: -0.05, high: 0.06 }, HELMET = { back: 0.06, wide: 0.06, low: 0.025, high: 0.13 }
/** So many looks across it and up it; twice as many across when nobody waits for it. */
const COLUMNS = 14, ROWS = 3
/** What is farther behind him than this is too pale to matter; and one thing stands out before the other when it is so much nearer. */
const FAR = 110, JUMPS = 1.3
/** Whatever has copies and is higher than this may be a post. */
const HIGH = 2

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

/** What stands there without being solid, so that no ray finds it: a pencil in a fence, a lamp on its pole. Where it is half way up, and how thick. */
interface Post { x: number; z: number; low: number; high: number; r: number }
const posts = new WeakMap<World, readonly Post[]>()
/** Half way up it: its middle, beside its foot, and half of how wide it is there. */
function waist(prop: Prop): { x: number; z: number; r: number; high: number } {
  const s = new Sink(), low = [Infinity, Infinity], most = [-Infinity, -Infinity]
  ;(prop.far ?? prop.draw)(s)
  let high = 0
  for (let i = 0; i < s.n; i += FLOATS) high = Math.max(high, s.data[i + 1]!)
  // Triangles go through the middle of it without having a corner there.
  for (let i = 0; i < s.n; i += FLOATS * 3) for (let a = 0; a < 3; a++) {
    const p = i + a * FLOATS, q = i + ((a + 1) % 3) * FLOATS, u = (high / 2 - s.data[p + 1]!) / (s.data[q + 1]! - s.data[p + 1]!)
    if (u >= 0 && u <= 1) [0, 2].forEach((k, n) => { const at = s.data[p + k]! + (s.data[q + k]! - s.data[p + k]!) * u; low[n] = Math.min(low[n]!, at); most[n] = Math.max(most[n]!, at) })
  }
  return { x: (low[0]! + most[0]!) / 2, z: (low[1]! + most[1]!) / 2, r: Math.max(most[0]! - low[0]!, most[1]! - low[1]!) / 2, high }
}
export function postsOf(w: World): readonly Post[] {
  let all = posts.get(w)
  if (!all) posts.set(w, (all = w.copies.filter(({ prop }) => !prop.solid).flatMap(({ prop, at, n }) => {
    const { x, z, r, high } = waist(prop)
    return Array.from({ length: n }, (_, i): Post => {
      const o = i * 15, size = Math.hypot(at[o + 6]!, at[o + 7]!, at[o + 8]!)
      return { x: at[o]! + at[o + 3]! * x + at[o + 9]! * z, z: at[o + 2]! + at[o + 5]! * x + at[o + 11]! * z, low: at[o + 1]!, high: at[o + 1]! + high * size, r: r * size }
    }).filter((p) => p.high - p.low > HIGH && p.r > 0)
  })))
  return all
}

export type Where = 'nose' | 'helmet'
/** Whether there is one there, as this eye sees him, or will be when both have gone on by so much. Never his own cheese, nor what stands before him. */
export function lineAt(w: World, s: State, own: Eye, where: Where, by: V3 = [0, 0, 0], fine = 1): boolean {
  const cols = COLUMNS * fine
  const e = { ...own, at: add(own.at, by, 1), aim: add(own.aim, by, 1) }
  const { yaw } = s.ride, ahead = unit(sub(e.aim, e.at)), right = unit(cross(ahead, e.up)), up = cross(right, ahead), field = where === 'nose' ? NOSE : HELMET
  const looks = Math.cos(yaw) * right[0] - Math.sin(yaw) * right[2]
  // The tip of his nose, but where one sees him from behind it is his cheek that ends there: so far to the side at least.
  const of = add(add(add(along(s, where === 'nose' ? 2.75 : 3.55), [Math.cos(yaw), 0, -Math.sin(yaw)], 0.2), right, where === 'nose' ? Math.sign(looks || 1) * Math.max(0.6, Math.abs(looks) * 0.9) : 0), by, 1)
  const d = sub(of, e.at), far = dot(d, ahead), high = 2 * Math.tan(e.wide / 2)
  if (far < 1) return false
  const [x0, y0] = [dot(d, right) / far / high, dot(d, up) / far / high]
  const [from, to] = where === 'nose' ? (looks > 0 ? [-field.back, field.wide] : [-field.wide, field.back]) : [-field.wide, field.wide]
  for (const p of postsOf(w)) {
    const [px, pz] = [p.x - e.at[0], p.z - e.at[2]], deep = px * ahead[0] + pz * ahead[2] + (p.low + 2 - e.at[1]) * ahead[1]
    if (deep < far + 1 || deep > far + FAR) continue
    const x = (px * right[0] + pz * right[2]) / deep / high - x0, r = p.r / deep / high
    if (x + r < from || x - r > to) continue
    const y = (h: number): number => (px * up[0] + pz * up[2] + (h - e.at[1]) * up[1]) / deep / high - y0
    // One of its edges, and it goes through most of the field; what is as wide as that is a wall behind him.
    if ([x - r, x + r].some((k) => k > from && k < to) && y(p.low) < field.low + (field.high - field.low) * 0.3 && y(p.high) > field.low + (field.high - field.low) * 0.7) return true
  }
  const deep = new Float64Array(cols * ROWS)
  for (let i = 0; i < cols; i++) for (let j = 0; j < ROWS; j++) {
    const x = x0 + from + ((to - from) * i) / (cols - 1), y = y0 + field.low + ((field.high - field.low) * j) / (ROWS - 1)
    const way = unit(add(add(ahead, right, x * high), up, y * high)), a = add(e.at, way, far + 1.4), hit = w.solid.ray(a, add(a, way, FAR), false, false)
    deep[i * ROWS + j] = hit ? Math.hypot(...sub(hit.at, e.at)) : FAR * 4
  }
  const jumps = (i: number, j: number): boolean => { const [a, b] = [deep[(i - 1) * ROWS + j]!, deep[i * ROWS + j]!]; return Math.max(a, b) > JUMPS * Math.min(a, b) }
  // Upright: from row to row no more than one column off.
  for (let i = 1; i < cols; i++) if (Array.from({ length: ROWS }, (_, j) => Array.from({ length: 2 * fine + 1 }, (_, n) => i - fine + n).some((k) => k > 0 && k < cols && jumps(k, j))).every(Boolean)) return true
  return false
}
