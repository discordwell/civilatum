import type { V3, World } from '../../types'
import { PLATE, TOP } from './ground'

/** A point on the bare plate about 15 m from `from`, away from `work`: level ground with nothing on it. */
export function clear(w: World, from: V3, work: V3): V3 {
  const away = Math.atan2(from[2] - work[2], from[0] - work[0])
  for (const far of [15, 20, 11, 26]) for (const turn of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    const [x, z] = [from[0] + Math.cos(away + turn) * far, from[2] + Math.sin(away + turn) * far]
    if (x < PLATE.x0 + 5 || x > PLATE.x1 - 5 || z < PLATE.z0 + 5 || z > PLATE.z1 - 5) continue
    const level = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => Math.abs((w.solid.under(x + a, TOP + 30, z + b)?.y ?? 0) - TOP) < 0.1)
    if (level) return [x, TOP, z]
  }
  return [from[0], TOP, from[2]]
}
