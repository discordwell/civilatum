import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import type { Prop, State, V3, World } from '../types'

// Where the crowns of the trees are. One rolls through one, and the painter makes it thin before him; but an eye that is in it sees nothing but leaves.

export const isTree = (id: string): boolean => /(tree|poplar|fir)$/i.test(id)
export interface Crown { x: number; z: number; low: number; high: number; r: number }
/** How wide a tree is, and from which height on, as it is drawn: from far away it is drawn plain, and just as wide. */
export function shapeOf(prop: Prop): { r: number; low: number; high: number } {
  const s = new Sink()
  ;(prop.far ?? prop.draw)(s)
  let [r, low, high] = [0, Infinity, 0]
  for (let i = 0; i < s.n; i += FLOATS) {
    const far = Math.hypot(s.data[i]!, s.data[i + 2]!)
    r = Math.max(r, far)
    high = Math.max(high, s.data[i + 1]!)
    if (far > 0.9) low = Math.min(low, s.data[i + 1]!)
  }
  return { r, low, high }
}
const all = new WeakMap<World, readonly Crown[]>()
export function crownsOf(w: World): readonly Crown[] {
  let list = all.get(w)
  if (!list) all.set(w, list = w.copies.filter((c) => isTree(c.prop.id)).flatMap((c) => {
    const { r, low, high } = shapeOf(c.prop)
    return Array.from({ length: c.n }, (_, i): Crown => {
      // A frame, already sized, and three numbers of its tint (types.ts Copies).
      const at = i * 15, size = Math.hypot(c.at[at + 6]!, c.at[at + 7]!, c.at[at + 8]!), y = c.at[at + 1]!
      return { x: c.at[at]!, z: c.at[at + 2]!, low: y + low * size, high: y + high * size, r: r * size }
    })
  }))
  return list
}
const shapes = new WeakMap<Prop, { r: number; high: number }>()
/** All that has been set down or lies loose within `far` metres and is as high as a table, trees and all, each as a post as wide as it is: for an eye that wants to see past it. What is not solid goes thin before him
 * (types.ts Prop), and stands there again as soon as he is not behind it. */
export function standsNear(w: World, s: State, at: V3, far: number): readonly Crown[] {
  const out: Crown[] = [], moved = new Map(s.loose.map((l) => [l.i, l.at])), near = (x: number, z: number): boolean => (x - at[0]) ** 2 + (z - at[2]) ** 2 < far * far
  w.loose.forEach(({ kind, at: home }, i) => {
    const [x, y, z] = moved.get(i) ?? home, [a, high, b] = kind.half
    if (high >= 0.4 && near(x, z)) out.push({ x, z, low: y - high, high: y + high, r: Math.max(a, b) })
  })
  for (const { prop, at: all, n } of w.copies) for (let k = 0; k < n * 15; k += 15) {
    const [x, y, z] = [all[k]!, all[k + 1]!, all[k + 2]!]
    if (!near(x, z)) continue
    let shape = shapes.get(prop)
    if (!shape) shapes.set(prop, (shape = shapeOf(prop)))
    const size = Math.hypot(all[k + 6]!, all[k + 7]!, all[k + 8]!), high = shape.high * size
    if (high >= 0.8) out.push({ x, z, low: y, high: y + high, r: shape.r * size })
  }
  return out
}
/** So much room it wants to the leaves, in metres. */
const ROOM = 0.7
/** From where an eye at `at` has to go to be out of the leaves, level; null where it is in none. */
export function outOfLeaves(w: World, at: V3): V3 | null {
  let out: V3 | null = null
  for (const { x, z, low, high, r } of crownsOf(w)) {
    const dx = at[0] - x, dz = at[2] - z, far = Math.hypot(dx, dz), deep = r + ROOM - far
    if (deep <= 0 || at[1] < low - ROOM || at[1] > high + ROOM) continue
    // Under its lower edge it is nearer than through its side.
    const l = far || 1
    out = [(out?.[0] ?? 0) + (dx / l) * deep, 0, (out?.[2] ?? 0) + (dz / l) * deep]
  }
  return out
}
/** Whether there are leaves between the two, or the second one is in some. */
export function inLeaves(w: World, a: V3, b: V3): boolean {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]], l = dx * dx + dz * dz || 1
  return crownsOf(w).some(({ x, z, low, high, r }) => {
    if (Math.abs(x - a[0]) > r + 20 || Math.abs(z - a[2]) > r + 20) return false
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / l)), y = a[1] + (b[1] - a[1]) * u
    return Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z) < r && y > low - 0.3 && y < high
  })
}
