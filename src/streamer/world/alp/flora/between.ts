import { drift, high, mown, one, trodden, type Sown } from './sown'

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
/** Out of the yard, straight into the sun: the first thing one rides into. */
const SUNWARD: Line = [[50, 101], [66, 111], [82, 122], [90, 140]]
export const BETWEEN: readonly Sown[] = [
  stand(EAST, -1, 6.6, 9), stand(EAST, 1, 5.2, 6),
  drift('buttercup', 128, 164, 9, 0.7), drift('sorrel', 112, 180, 9, 0.6), drift('bellflower', 134, 184, 6, 0.6), drift('plantain', 104, 160, 7, 0.7), drift('clock', 121, 165.4, 5, 0.6), drift('daisy', 150, 169, 6, 0.8),
  stand(SUNWARD, -1, 5.6, 8, 5.2), stand(SUNWARD, 1, 4.6, 8, 5.4),
  { ...drift('buttercup', 0, 0, 3, 0.75), along: beside(SUNWARD, -6.2) }, one('clock', 75.2, 115.4), one('clock', 77.8, 116.1), one('clock', 118.6, 172.1), one('clock', 120.4, 173.9), drift('clock', 72, 108.4, 3, 0.9), drift('poppy', 63, 116.5, 5, 0.8), drift('bellflower', 74, 124, 5, 0.6), drift('daisy', 57, 111, 5, 0.9), drift('clover', 79, 113.6, 4, 0.8),
  // And what grows in each place until somebody builds it and says it better.
  mown(-6, 100, 58, 38), trodden(0, 96, 46, 14),
  high(-8, -214, [92, 30], 7), high(-20, -170, [70, 16], 5.6), drift('sorrel', -40, -206, 26, 0.6), drift('yarrow', 30, -212, 22, 0.55), drift('buttercup', -8, -176, 24, 0.6), drift('clock', -36, -187, 12, 0.6), drift('bellflower', 48, -180, 16, 0.6), drift('aster', -52, -204, 13, 0.8), drift('yarrow', -34, -222, 12, 0.8), drift('bellflower', -6, -204, 13, 0.8), drift('cornflower', 22, -196, 11, 0.7), drift('daisy', -58, -176, 9, 0.7),
  mown(-190, -26, 44), trodden(-152, 100, 40, 32), mown(158, 98, 46, 34), drift('poppy', 118, 128, 16, 0.6), drift('cornflower', 134, 142, 15, 0.55), drift('daisy', 150, 120, 26, 0.6),
  { at: [0, 200], size: [70, 34], grass: 0.6, thick: 0.9 }, drift('aster', -22, 206, 18, 0.7), drift('aster', 30, 212, 14, 0.7), drift('bellflower', 6, 214, 12, 0.6),
  { at: [-204, -216], size: 80, soft: 20, grass: 0.45, thick: 0.45, damp: 0.9, flowers: 0.1 },
]
