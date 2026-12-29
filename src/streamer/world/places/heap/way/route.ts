import type { V3, Way, World } from '../../../types'
import { onTrack, trackOf, type Track } from '../ball'

// The way up as one line: the wide way, and the ramp to the gate on the end of it. `d` is metres along it, `aside` metres to
// the right of whoever goes up it: the mountain is on his left, and on his right there is nothing.

const lines = new WeakMap<World, Way>()
export function routeOf(w: World): Track | null {
  let line = lines.get(w)
  if (!line) {
    const [wide, gate] = [w.ways['heap.wide'], w.ways['heap.gate']]
    if (!wide || !gate) return null
    lines.set(w, line = { id: 'heap.route', points: [...wide.points, ...gate.points.slice(1)] })
  }
  return trackOf(line)
}

export interface Here { d: number; aside: number; /** The road's middle there, how it runs, and the yaw of that. */ at: V3; go: V3; yaw: number }
export const yawOf = (go: V3): number => Math.atan2(-go[2], go[0])
/** The point of it next to `p`, near its height; null if it is farther than `reach`. */
export function locate(t: Track, p: V3, reach = 16): Here | null {
  let [best, d] = [reach * reach, -1]
  for (let i = 1; i < t.at.length; i++) {
    const [a, b] = [t.at[i - 1]!, t.at[i]!]
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]]
    const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz || 1)))
    const [ox, oy, oz] = [p[0] - a[0] - dx * u, p[1] - a[1] - (b[1] - a[1]) * u, p[2] - a[2] - dz * u]
    // The turns of it lie over each other: its own height decides.
    const far = ox * ox + oz * oz + (Math.abs(oy) > 9 ? 1e4 : 0)
    if (far < best) [best, d] = [far, t.far[i - 1]! + (t.far[i]! - t.far[i - 1]!) * u]
  }
  if (d < 0) return null
  const { at, go } = onTrack(t, d)
  const l = Math.hypot(go[0], go[2]) || 1
  return { d, aside: ((p[2] - at[2]) * go[0] - (p[0] - at[0]) * go[2]) / l, at, go, yaw: yawOf(go) }
}
/** A point beside it: so far along, so far to the right, so far above. */
export function beside(t: Track, d: number, aside = 0, up = 0): V3 {
  const { at, go } = onTrack(t, d)
  const l = Math.hypot(go[0], go[2]) || 1
  return [at[0] - (go[2] / l) * aside, at[1] + up, at[2] + (go[0] / l) * aside]
}
