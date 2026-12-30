import { add, cross, hex, unit } from '../../deadwatch/ending/mesh'
import { hatOf } from '../hero/hats'
import { STUFF, type RGB, type Sink, type V3 } from '../types'

// The shape he leaves where he has come down: arms wide, legs apart, two round ears and a tail, and every hat he had on.

const DARK: RGB = hex(0x2a1c33), RIM: RGB = hex(0x8f6a4a)

/** Lying with his head along x: where the middle of each part is, its two halves, and how it is turned. */
const PARTS: readonly (readonly [x: number, z: number, long: number, wide: number, way: number])[] = [
  [-0.1, 0, 0.72, 0.56, 0], [0.78, 0, 0.62, 0.66, 0], ...[-1, 1].flatMap((side) => [[0.95, side * 0.66, 0.34, 0.34, 0], [0.2, side * 0.92, 0.6, 0.17, side * 1.25], [-0.85, side * 0.5, 0.5, 0.19, side * -0.45]] as const),
  [-1.35, 0.1, 0.6, 0.07, 0.25],
]
/** Whether a point is in it, so far from its middle on the map. For draw/tread.ts, which presses grass and sand down there. */
export function within(dx: number, dz: number, yaw: number): boolean {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)], [x, z] = [dx * c - dz * s, dx * s + dz * c]
  return PARTS.some(([px, pz, a, b, way]) => {
    const [cw, sw] = [Math.cos(way), Math.sin(way)], [u, v] = [(x - px) * cw + (z - pz) * sw, (z - pz) * cw - (x - px) * sw]
    return (u / (a + 0.1)) ** 2 + (v / (b + 0.1)) ** 2 < 1
  })
}

/** `k` how much of it there is yet; `n` the way out of the ground; his head lies the way `yaw` says. `hats` from the bottom up. `deep` is the colour of what is in it, `rim` of what it has thrown up. */
export function print(s: Sink, at: V3, n: V3, yaw: number, k: number, { hats = [], deep = DARK, rim = RIM, torn = 0, size = 1, stuff = STUFF.flat }: { hats?: readonly string[]; deep?: RGB; rim?: RGB; /** How ragged its edge is, 0 to 1. */ torn?: number; size?: number; stuff?: number } = {}): void {
  k *= size
  const z = unit(cross([Math.cos(yaw), 0, -Math.sin(yaw)], n)), x = cross(n, z)
  const spot = (px: number, pz: number, a: number, b: number, way: number, c: RGB, up: number): void => {
    const many = 16
    const [cw, sw] = [Math.cos(way), Math.sin(way)]
    const p = (i: number): V3 => {
      const rags = 1 + torn * 0.22 * Math.sin((i % many) * 2.7 + px * 5) * (c === rim ? 1 : 0.35)
      const [u, v] = [Math.cos((i / many) * 6.2832) * a * rags, Math.sin((i / many) * 6.2832) * b * rags]
      return add(add(add(at, x, (px + u * cw - v * sw) * k), z, (pz + u * sw + v * cw) * k), n, up)
    }
    const mid = add(add(add(at, x, px * k), z, pz * k), n, up)
    s.room(many * 3)
    for (let i = 0; i < many; i++) for (const q of [mid, p(i + 1), p(i)]) s.corner(q[0], q[1], q[2], n[0], n[1], n[2], c, c === rim || !torn ? stuff : STUFF.flat)
  }
  for (const [c, g, up] of [[rim, 0.14, 0.05], [deep, 0, 0.08]] as const) {
    for (const [px, pz, a, b, way] of PARTS) spot(px, pz, a + g, b + g, way, c, up)
    let high = 1.36
    hats.forEach((id, i) => {
      const tall = Math.max(0.2, hatOf(id).tall)
      spot(high + tall / 2, 0.12 * Math.sin(i * 2.1), tall * 0.62 + g, 0.4 + 0.12 * Math.sin(i * 1.7) + g, 0.2 * Math.sin(i * 3), c, up)
      high += tall
    })
  }
}
