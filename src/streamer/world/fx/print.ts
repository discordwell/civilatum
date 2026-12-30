import { add, cross, hex, unit } from '../../deadwatch/ending/mesh'
import { hatOf } from '../hero/hats'
import { STUFF, type RGB, type Sink, type V3 } from '../types'

// The shape he leaves where he has come down: arms wide, legs apart, two round ears and a tail, and every hat he had on.

const DARK: RGB = hex(0x2a1c33), RIM: RGB = hex(0x8f6a4a)

/** `k` how much of it there is yet; `n` the way out of the ground; his head lies the way `yaw` says. `hats` from the bottom up. `deep` is the colour of what is in it, `rim` of what it has thrown up. */
export function print(s: Sink, at: V3, n: V3, yaw: number, k: number, { hats = [], deep = DARK, rim = RIM }: { hats?: readonly string[]; deep?: RGB; rim?: RGB } = {}): void {
  const z = unit(cross([Math.cos(yaw), 0, -Math.sin(yaw)], n)), x = cross(n, z)
  const spot = (px: number, pz: number, a: number, b: number, way: number, c: RGB, up: number): void => {
    const many = 16
    const [cw, sw] = [Math.cos(way), Math.sin(way)]
    const p = (i: number): V3 => {
      const [u, v] = [Math.cos((i / many) * 6.2832) * a, Math.sin((i / many) * 6.2832) * b]
      return add(add(add(at, x, (px + u * cw - v * sw) * k), z, (pz + u * sw + v * cw) * k), n, up)
    }
    const mid = add(add(add(at, x, px * k), z, pz * k), n, up)
    s.room(many * 3)
    for (let i = 0; i < many; i++) for (const q of [mid, p(i + 1), p(i)]) s.corner(q[0], q[1], q[2], n[0], n[1], n[2], c, STUFF.flat)
  }
  for (const [c, g, up] of [[rim, 0.14, 0.05], [deep, 0, 0.08]] as const) {
    spot(-0.1, 0, 0.72 + g, 0.56 + g, 0, c, up)
    spot(0.78, 0, 0.62 + g, 0.66 + g, 0, c, up)
    for (const side of [-1, 1]) {
      spot(0.95, side * 0.66, 0.34 + g, 0.34 + g, 0, c, up)
      spot(0.2, side * 0.92, 0.6 + g, 0.17 + g, side * 1.25, c, up)
      spot(-0.85, side * 0.5, 0.5 + g, 0.19 + g, side * -0.45, c, up)
    }
    spot(-1.35, 0.1, 0.6 + g, 0.07 + g, 0.25, c, up)
    let high = 1.36
    hats.forEach((id, i) => {
      const tall = Math.max(0.2, hatOf(id).tall)
      spot(high + tall / 2, 0.12 * Math.sin(i * 2.1), tall * 0.62 + g, 0.4 + 0.12 * Math.sin(i * 1.7) + g, 0.2 * Math.sin(i * 3), c, up)
      high += tall
    })
  }
}
