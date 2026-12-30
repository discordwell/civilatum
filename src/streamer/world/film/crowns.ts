import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import type { V3, World } from '../types'

// What one can walk through and not see through: the crown of a tree, a sail, a bunch of flags. Nothing solid knows of them.

export interface Crown { o: V3; r: number }
/** Half the size from which on it hides him. */
const BIG = 1.1
const all = new WeakMap<World, readonly Crown[]>()

function crownsOf(w: World): readonly Crown[] {
  let list = all.get(w)
  if (list) return list
  const out: Crown[] = []
  const sink = new Sink()
  for (const { prop, at, n } of w.copies) {
    if (prop.solid === true) continue
    sink.clear()
    ;(prop.far ?? prop.draw)(sink)
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    for (let i = 0; i < sink.n; i += FLOATS) for (let k = 0; k < 3; k++) (low[k] = Math.min(low[k]!, sink.data[i + k]!)), (high[k] = Math.max(high[k]!, sink.data[i + k]!))
    const half = [0, 1, 2].map((k) => (high[k]! - low[k]!) / 2)
    const wide = Math.min(half[0]!, half[2]!)
    if (!(wide > BIG) || half[1]! < BIG) continue
    // Of something tall it is the top that is wide.
    const y = half[1]! > wide ? high[1]! - wide : low[1]! + half[1]!
    const [cx, cz] = [low[0]! + half[0]!, low[2]! + half[2]!]
    for (let i = 0; i < n; i++) {
      // Twelve numbers of a frame, and three of its tint.
      const f = at.subarray(i * 15, i * 15 + 12)
      const size = Math.hypot(f[3]!, f[4]!, f[5]!)
      out.push({ o: [0, 1, 2].map((k) => f[k]! + f[3 + k]! * cx + f[6 + k]! * y + f[9 + k]! * cz) as unknown as V3, r: wide * size * 0.85 })
    }
  }
  all.set(w, (list = out))
  return list
}
export const crownsNear = (w: World, p: V3, far: number): Crown[] => crownsOf(w).filter(({ o }) => Math.hypot(o[0] - p[0], o[2] - p[2]) < far)

/** Whether one of them lies on the way from a to b, and b itself is not in it. */
export function through(list: readonly Crown[], a: V3, b: V3): boolean {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...d) || 1
  for (const { o, r } of list) {
    if (Math.hypot(o[0] - b[0], o[1] - b[1], o[2] - b[2]) < r + 1) continue
    const u = Math.max(0, Math.min(1, ((o[0] - a[0]) * d[0] + (o[1] - a[1]) * d[1] + (o[2] - a[2]) * d[2]) / long ** 2))
    if (Math.hypot(a[0] + d[0] * u - o[0], a[1] + d[1] * u - o[1], a[2] + d[2] * u - o[2]) < r) return true
  }
  return false
}
