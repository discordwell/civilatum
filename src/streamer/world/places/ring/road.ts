import type { V3 } from '../../types'

/** The ring road's own points, x, z and y, every 40 m clockwise on the map from the plate's crossing; 1,080 m in all. */
export const RING: readonly V3[] = ([[0, 170, 4], [-40, 167, 4], [-79, 157, 5], [-111, 134, 6], [-137, 104, 7], [-156, 68, 8], [-168, 31, 7], [-168, -9, 10], [-159, -48, 13],
  [-145, -86, 14], [-123, -119, 12], [-95, -147, 10], [-60, -166, 7], [-20, -171, 5], [20, -168, 5], [59, -161, 5], [96, -147, 7], [124, -119, 8], [145, -85, 12],
  [160, -48, 13], [170, -9, 7], [171, 31, 5], [157, 68, 7], [134, 101, 7], [108, 132, 6], [77, 156, 5], [40, 169, 4]] as const).map(([x, z, y]) => [x, y, z] as const)

export const LONG = 1080
/** A point `s` metres along it, `side` metres off its middle to the right of whoever goes clockwise, and the way it goes there. */
export function along(s: number, side = 0): { x: number; z: number; yaw: number } {
  const n = RING.length
  const u = ((((s / LONG) * n) % n) + n) % n
  const i = Math.floor(u)
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => RING[(i + k + n) % n])
  const t = u - i
  const at = (k: 0 | 2): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
  const go = (k: 0 | 2): number => 0.5 * (c[k] - a[k] + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t)
  const [dx, dz] = [go(0), go(2)]
  const l = Math.hypot(dx, dz)
  return { x: at(0) - (dz / l) * side, z: at(2) + (dx / l) * side, yaw: Math.atan2(-dz, dx) }
}
