import { add, clamp, hex, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { cutout, type P2 } from '../../places/plate/shape'
import { STUFF, type Shot } from '../../types'

// The other thing an arrow can be: an open hand that takes hold of the page and pulls. Flat like the arrow, white, with a black rim.

const paper: RGB = [1, 1, 1], line: RGB = hex(0x15131f)

/** A strip with round ends from a to b, `r` to each side. */
function strip([ax, ay]: P2, [bx, by]: P2, r: number, n = 6): P2[] {
  const a = Math.atan2(by - ay, bx - ax)
  const out: P2[] = []
  for (let i = 0; i <= n; i++) out.push([bx + Math.cos(a - Math.PI / 2 + (i / n) * Math.PI) * r, by + Math.sin(a - Math.PI / 2 + (i / n) * Math.PI) * r])
  for (let i = 0; i <= n; i++) out.push([ax + Math.cos(a + Math.PI / 2 + (i / n) * Math.PI) * r, ay + Math.sin(a + Math.PI / 2 + (i / n) * Math.PI) * r])
  return out
}
const FINGERS: readonly (readonly [x: number, long: number, lean: number])[] = [[-1.24, 2.3, -0.12], [-0.42, 2.85, -0.03], [0.42, 2.75, 0.05], [1.22, 2.05, 0.15]]

/** `closed` 0 an open hand, 1 it holds. Its wrist is at `foot`; it stands before the world as the arrow does. */
export function grip(s: Sink, foot: V3, shot: Pick<Shot, 'at'>, closed: number, size = 1.35, back = 0.35): void {
  const l = Math.hypot(shot.at[0] - foot[0], shot.at[2] - foot[2]) || 1
  const to: V3 = [(shot.at[0] - foot[0]) / l, 0, (shot.at[2] - foot[2]) / l]
  const [c, n] = [Math.cos(back), Math.sin(back)]
  const y: V3 = [-to[0] * n, c, -to[2] * n], x: V3 = [to[0] * c, n, to[2] * c]
  const z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  const f: Frame = { o: foot, x: mul(x, size), y: mul(y, size), z: mul(z, size) }
  const k = clamp(closed)
  const parts: P2[][] = [strip([-0.75, 1.3], [0.75, 1.3], 1.28, 8)]
  for (const [fx, long, lean] of FINGERS) {
    const high = 2.1 + long * (1 - 0.74 * k)
    parts.push(strip([fx * (1 - 0.06 * k), 1.6], [fx + lean * high * (1 - k), high], 0.43))
  }
  parts.push(strip([-1.2, 0.9], [-2.35 + 1.15 * k, 2.15 - 0.55 * k], 0.44))
  const from = s.n
  for (const black of [true, false]) for (const [i, p] of parts.entries()) {
    const at = add(foot, x, (black ? -0.12 : 0.02 + i * 0.012) * size)
    cutout(s, { ...f, o: at }, black ? fat(p, 0.17) : p, { thick: black ? 0.4 : 0.3, front: black ? line : paper, back: line, edge: line, stuff: STUFF.cutting, side: STUFF.cutting })
  }
  // What parts one finger from the next.
  for (const fx of [-0.83, 0, 0.83]) cutout(s, { ...f, o: add(foot, x, 0.09 * size) }, strip([fx, 1.75 + 0.5 * k], [fx, 2.35 + 0.35 * k], 0.06, 2), { thick: 0.3, front: line, edge: line, stuff: STUFF.cutting, side: STUFF.cutting })
  for (let i = from; i < s.n; i += 10) {
    const m = Math.hypot(s.data[i + 3]!, s.data[i + 4]!, s.data[i + 5]!) || 1
    for (let a = 3; a < 6; a++) s.data[i + a]! /= m
  }
}
/** The same shape, so much larger all round. */
function fat(p: readonly P2[], by: number): P2[] {
  const n = p.length
  const mid: P2 = [p.reduce((a, q) => a + q[0], 0) / n, p.reduce((a, q) => a + q[1], 0) / n]
  return p.map(([x, y], i) => {
    const [a, b] = [p[(i + n - 1) % n]!, p[(i + 1) % n]!], [ux, uy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(ux, uy) || 1
    const k = (uy / l) * (x - mid[0]) - (ux / l) * (y - mid[1]) > 0 ? 1 : -1
    return [x + (uy / l) * by * k, y - (ux / l) * by * k] as const
  })
}
