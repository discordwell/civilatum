import { RING } from '../../land/ways'

// The ring road as a line one can stand things along: `s` metres from the plate's crossing, clockwise on the map, and so
// many to the right of whoever goes that way.

/** The points every so many metres, close enough together to be straight in between. */
const STEP = 2
const fine: { x: number; z: number; s: number }[] = []
const n = RING.length
for (let i = 0; i < n; i++) {
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => RING[(i + k + n) % n])
  for (let k = 0; k < 40; k++) {
    const t = k / 40
    const at = (j: 0 | 2): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
    const [x, z, last] = [at(0), at(2), fine.at(-1)]
    fine.push({ x, z, s: last ? last.s + Math.hypot(x - last.x, z - last.z) : 0 })
  }
}
export const LONG = fine.at(-1)!.s + Math.hypot(fine.at(-1)!.x - fine[0].x, fine.at(-1)!.z - fine[0].z)
const LINE: { x: number; z: number }[] = []
for (let i = 0, k = 0; i < Math.round(LONG / STEP); i++) {
  const s = (i * LONG) / Math.round(LONG / STEP)
  while (k < fine.length - 2 && fine[k + 1].s < s) k++
  const u = (s - fine[k].s) / (fine[k + 1].s - fine[k].s)
  LINE.push({ x: fine[k].x + (fine[k + 1].x - fine[k].x) * u, z: fine[k].z + (fine[k + 1].z - fine[k].z) * u })
}
const M = LINE.length
const REAL = LONG / M
const point = (i: number) => LINE[((i % M) + M) % M]

export interface OnRing { x: number; z: number; yaw: number }
export function along(s: number, side = 0): OnRing {
  const f = s / REAL
  const i = Math.floor(f)
  const [a, b, c] = [point(i), point(i + 1), point(i + 2)]
  const u = f - i
  const [dx, dz] = [b.x - a.x + (c.x - b.x - b.x + a.x) * u, b.z - a.z + (c.z - b.z - b.z + a.z) * u]
  const l = Math.hypot(dx, dz)
  return { x: a.x + (b.x - a.x) * u - (dz / l) * side, z: a.z + (b.z - a.z) * u + (dx / l) * side, yaw: Math.atan2(-dz, dx) }
}
/** The other way round: where on the ring a point is, and how far off its middle. */
export function whereOn(x: number, z: number): { s: number; side: number } {
  let [best, at] = [Infinity, 0]
  for (let i = 0; i < M; i += 4) {
    const d = (LINE[i].x - x) ** 2 + (LINE[i].z - z) ** 2
    if (d < best) [best, at] = [d, i]
  }
  let out = { s: 0, side: 0, d: Infinity }
  for (let i = at - 4; i <= at + 4; i++) {
    const [a, b] = [point(i), point(i + 1)]
    const [dx, dz] = [b.x - a.x, b.z - a.z]
    const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
    const [ox, oz] = [x - a.x - dx * u, z - a.z - dz * u]
    const d = Math.hypot(ox, oz)
    if (d < out.d) out = { d, s: (((i + u) * REAL) % LONG + LONG) % LONG, side: Math.sign(oz * dx - ox * dz) * d }
  }
  return out
}
