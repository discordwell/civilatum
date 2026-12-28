// The cheese: a fat wheel, holes in both its faces, red wax round its rim, and one wedge gone. Made once; it turns about z.
import { Sink, add, dice, hex, mix3, unit, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { WHEEL } from '../tuning'
import { block, put } from './kit'
import { STUFF } from './shaders'

const SKIN = hex(0xf9b22c)
const HOLE = hex(0xe08a12)
const PASTE = hex(0xffd267)
const WAX = hex(0xbf1420)
/** Half its width. */
export const FAT = 0.56
const RIND = 0.085

/** Holes: where on the face, by angle and distance, and how big. The shader digs them (shaders.ts). */
const HOLES: readonly (readonly [number, number, number])[] = [
  [0.35, 0.6, 0.17],
  [1.15, 0.36, 0.12],
  [1.5, 0.7, 0.14],
  [2.2, 0.55, 0.2],
  [2.95, 0.74, 0.1],
  [3.25, 0.3, 0.1],
  [3.75, 0.62, 0.15],
  [5.55, 0.62, 0.17],
  [5.95, 0.3, 0.07],
  [2.7, 0.16, 0.06],
  [0.85, 0.77, 0.08],
  [6.15, 0.78, 0.07],
]
export const PITS: readonly V3[] = HOLES.map(([a, d, r]) => [Math.cos(a) * d, Math.sin(a) * d, r])

/** With its missing wedge pointing straight down at angle 0, as the engine counts it. `cube`: the day it is a cube. */
export function makeWheel(cube = false): Sink {
  const s = new Sink()
  if (cube) {
    block(s, put(0, 0, 0), [0.86, 0.86, FAT * 1.3], SKIN, STUFF.cheese, 0.07)
    block(s, put(0, 0, 0), [0.9, 0.9, FAT * 0.9], WAX, STUFF.wax, 0.06)
    return s
  }
  const down = -Math.PI / 2
  const [from, to] = [down + WHEEL.gap, down + 2 * Math.PI - WHEEL.gap]
  const segs = 120
  const rows = 7
  const angle = (i: number): number => from + ((to - from) * i) / segs
  // Both faces, a little fuller in the middle.
  const inner = 1 - RIND
  const e = 0.012
  const swell = (r: number): number => 0.04 * Math.sqrt(Math.max(0, 1 - (r / inner) ** 2 * 0.98))
  for (const side of [1, -1])
    for (let i = 0; i < segs; i++) {
      s.room(rows * 6)
      for (let k = 0; k < rows; k++) {
        const [a, b, p, q] = [angle(i), angle(i + 1), (inner * k) / rows, (inner * (k + 1)) / rows]
        for (const [t, r] of [
          [a, p],
          [b, p],
          [b, q],
          [a, p],
          [b, q],
          [a, q],
        ] as const)
          s.corner(
            Math.cos(t) * r,
            Math.sin(t) * r,
            side * (FAT + swell(r)),
            ...unit([Math.cos(t) * r * 0.05, Math.sin(t) * r * 0.05, side]),
            SKIN,
            STUFF.face,
          )
      }
    }
  // The wax: up over the edge from both faces, and round the rim.
  const rind: readonly (readonly [number, number, number, number])[] = [
    [inner, FAT - 0.005, -0.4, 1],
    [inner + 0.02, FAT + 0.028, 0, 1],
    [1 - 0.045, FAT + 0.02, 0.5, 0.86],
    [1 - 0.008, FAT - 0.05, 0.95, 0.3],
    [1, FAT - 0.13, 1, 0],
  ]
  const ring = [
    ...rind.map(([r, z, nr, nz]) => [r, z, nr, nz] as const),
    ...[...rind].reverse().map(([r, z, nr, nz]) => [r, -z, nr, -nz] as const),
  ]
  for (let i = 0; i < segs; i++)
    for (let k = 1; k < ring.length; k++) {
      s.room(6)
      const [a, b] = [angle(i), angle(i + 1)]
      const P = (t: number, j: number): void => {
        const [r, z, nr, nz] = ring[j]!
        s.corner(Math.cos(t) * r, Math.sin(t) * r, z, ...unit([Math.cos(t) * nr, Math.sin(t) * nr, nz]), WAX, STUFF.wax)
      }
      for (const [t, j] of [
        [a, k - 1],
        [b, k - 1],
        [b, k],
        [a, k - 1],
        [b, k],
        [a, k],
      ] as const)
        P(t, j)
    }
  // Where the wedge was: two cut sides, paler, with half holes in them, and the wax's thin line.
  for (const [a, way] of [
    [from, -1],
    [to, 1],
  ] as const) {
    const [ca, sa] = [Math.cos(a), Math.sin(a)]
    const n: V3 = [-sa * way, ca * way, 0]
    const cells = 26
    const pits = [0, 1, 2, 3, 4].map((i) => ({
      r: 0.2 + 0.16 * i + 0.04 * dice(i + a),
      z: (dice(i * 3 + a) - 0.5) * 0.75,
      q: 0.07 + 0.07 * dice(i * 7 + a),
    }))
    const deep = (r: number, z: number): number =>
      Math.max(0, ...pits.map((p) => p.q * Math.sqrt(Math.max(0, 1 - ((r - p.r) ** 2 + (z - p.z) ** 2) / p.q ** 2))))
    const V = (r: number, z: number): void => {
      const d = deep(r, z)
      const [dr, dz] = [(deep(r + e, z) - deep(r - e, z)) / (2 * e), (deep(r, z + e) - deep(r, z - e)) / (2 * e)]
      const m = unit(add(n, [ca * dr, sa * dr, dz], 1))
      s.corner(
        ca * r - n[0] * d,
        sa * r - n[1] * d,
        z,
        ...m,
        mix3(PASTE, HOLE, Math.min(1, d * 7)) as RGB,
        STUFF.cheese,
      )
    }
    s.room(cells * cells * 6)
    for (let i = 0; i < cells; i++)
      for (let k = 0; k < cells; k++) {
        const [r0, r1] = [(inner * i) / cells, (inner * (i + 1)) / cells]
        const wide = (r: number): number => FAT + swell(r)
        const z = (r: number, j: number): number => wide(r) * (-1 + (2 * j) / cells)
        for (const [r, j] of [
          [r0, k],
          [r1, k],
          [r1, k + 1],
          [r0, k],
          [r1, k + 1],
          [r0, k + 1],
        ] as const)
          V(r, z(r, j))
      }
    s.quad(
      [ca * inner, sa * inner, -FAT],
      [ca, sa, -FAT + 0.09],
      [ca, sa, FAT - 0.09],
      [ca * inner, sa * inner, FAT],
      n,
      WAX,
      STUFF.wax,
    )
  }
  return s
}
