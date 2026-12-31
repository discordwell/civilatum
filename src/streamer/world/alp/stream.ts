import { clamp, hills, mix, rise } from '../land/noise'
import type { Water } from '../types'

// The brook: from the spring under the rocks over a fall into its pool, down to the mill, and in the south-east over the edge. Its water is level in each piece; between two of them it falls.

/** One piece after the other: where, how high its water stands, half as wide as that is. `falls`: into the next one in one leap. */
interface Piece { id: string; at: readonly (readonly [x: number, z: number])[]; y: number; wide: number; falls?: true }
export const PIECES: readonly Piece[] = [
  { id: 'spring', at: [[188, -300], [187, -280]], y: 100, wide: 7, falls: true },
  { id: 'fall', at: [[186, -240], [182, -222]], y: 76, wide: 15 },
  { id: 'high', at: [[176, -196], [166, -170], [168, -146]], y: 69, wide: 6.5 },
  { id: 'bend', at: [[178, -122], [194, -100]], y: 59, wide: 7 },
  { id: 'mill', at: [[208, -76], [212, -58]], y: 50, wide: 13, falls: true },
  { id: 'below', at: [[220, -34], [234, -12]], y: 40, wide: 7 },
  { id: 'low', at: [[246, 10], [258, 34]], y: 31, wide: 7 },
  { id: 'last', at: [[268, 58], [274, 74]], y: 23.5, wide: 11, falls: true },
]
/** Its whole way, with the height of its water at each point. Behind the last it goes out into the air. */
const WAY: readonly (readonly [x: number, z: number, y: number, wide: number])[] = [...PIECES.flatMap((p) => p.at.map(([x, z]) => [x, z, p.y, p.wide] as const)), [292, 98, 20, 8], [330, 130, 18, 8]]

/** How far a point is from its middle, how high the water is there, and how wide. */
export function brook(x: number, z: number): { d: number; y: number; wide: number; i: number } {
  let [d, y, wide, at] = [Infinity, 0, 1, 0]
  if (x < 120 || z > 170) return { d, y, wide, i: 0 }
  for (let i = 1; i < WAY.length; i++) {
    const [p, q] = [WAY[i - 1], WAY[i]], [a, b] = [q[0] - p[0], q[1] - p[1]]
    const t = clamp(((x - p[0]) * a + (z - p[1]) * b) / (a * a + b * b)), far = Math.hypot(p[0] + a * t - x, p[1] + b * t - z)
    if (far < d) [d, y, wide, at] = [far, mix(p[2], q[2], rise(0.25, 0.75, t)), mix(p[3], q[3], t), i - 1 + t]
  }
  return { d: d + hills(x / 9, z / 9, 7) * 0.9, y, wide, i: at }
}
/** The land with its bed in it. */
export function bed(x: number, z: number, land: number): number {
  const { d, y, wide } = brook(x, z)
  if (d > wide + 34) return land
  const deep = y - 1.7
  return d < wide ? mix(deep, y + 0.5, rise(wide * 0.55, wide, d)) : mix(y + 0.5, land, rise(wide, wide + 30, d))
}
export const WATERS: readonly Water[] = PIECES.map(({ id, at, y, wide }) => {
  const xs = at.map((p) => p[0]), zs = at.map((p) => p[1]), r = wide + 9
  const [[ax, az], [bx, bz]] = [at[0], at.at(-1)!], l = Math.hypot(bx - ax, bz - az) || 1
  return {
    id: `brook.${id}`, y, box: [Math.min(...xs) - r, Math.min(...zs) - r, Math.max(...xs) + r, Math.max(...zs) + r] as const,
    inside: (x: number, z: number) => { const b = brook(x, z); return b.d < wide + 3 && Math.abs(b.y - y) < 0.6 },
    flow: (): readonly [number, number] => [((bx - ax) / l) * 1.6, ((bz - az) / l) * 1.6],
  }
})
