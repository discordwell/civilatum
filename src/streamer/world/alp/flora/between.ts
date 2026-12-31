import { drift, mown, type Sown } from './sown'

// What somebody has composed along the round, between the places: where the grass stands like a wood on both sides, and where it opens. Whatever is not in here grows as the land has it (grows.ts), and a place has the last word over both.

type Line = readonly (readonly [x: number, z: number])[]
/** Beside a path: the line moved so many metres to its right. */
const beside = (line: Line, by: number): Line => line.map(([x, z], i) => {
  const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!], [dx, dz] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dz) || 1
  return [x - (dz / l) * by, z + (dx / l) * by] as const
})
/** A stand along it, from its edge on: so far beside it, so deep, so high. */
const stand = (line: Line, side: -1 | 1, grass: number, deep = 7, from = 5.6): Sown => ({ at: line[0]!, size: deep / 2, along: beside(line, side * (from + deep / 2)), soft: 1.6, grass, thick: 1 })

/** Past the garden and along the edge: the sun comes up at its end. */
const EAST: Line = [[88, 142], [98, 161], [118, 170], [142, 177], [168, 173]]
export const BETWEEN: readonly Sown[] = [
  stand(EAST, -1, 6.6, 9), stand(EAST, 1, 5.2, 6),
  drift('buttercup', 128, 164, 9, 0.7), drift('sorrel', 112, 180, 9, 0.6), drift('bellflower', 134, 184, 6, 0.6), drift('plantain', 104, 160, 7, 0.7), drift('clock', 121, 165.4, 5, 0.6), drift('daisy', 150, 169, 6, 0.8),
  mown(0, 100, 74, 38),
]
