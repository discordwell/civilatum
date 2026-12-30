import { atIn, dice, hex, mul, rod, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { tri } from '../../roll/props/kit'
import { STUFF } from '../types'

// Straw and uncoated board. The sun warms both substantially on the island.
export const manila = hex(0xcbce7c)
export const straw = hex(0xd3ce80)
export const kraft = hex(0x9b9d84)
export const greyBoard = hex(0x949593)
export const whiteBoard = hex(0xd2d2c6)
export const packing = hex(0xb17844)

/** Across the page. The dispenser leaves little teeth on the end, sometimes on both ends. */
export function strip(s: Sink, f: Frame, long: number, wide: number,
  ends: 'left' | 'right' | 'both' | 'none' = 'both', colour: RGB = packing) {
  const p = (x: number, y: number) => atIn(f, [long * x / 2, wide * y / 2, 0])
  s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), f.z, colour, STUFF.tape)
  if (ends === 'none') return
  for (const k of [-1, 1]) {
    if (ends === (k < 0 ? 'right' : 'left')) continue
    const count = Math.max(4, Math.round(wide * 12))
    for (let i = 0; i < count; i++) {
      const v = (j: number) => k * (2 * (i + j) / count - 1)
      const end = k * (1 + (0.05 + 0.12 * dice(i + k * 43)) * wide / long)
      tri(s, p(k, v(0)), p(end, v(0.44)), p(k, v(1)), f.z, colour, STUFF.tape)
    }
  }
}

/** One strip over a carton, folded down the two sides. */
export function seal(s: Sink, f: Frame, [x, y, z]: V3) {
  const wide = Math.min(z * 0.32, 0.8), down = Math.min(y * 0.5, 0.82)
  for (const k of [-1, 1]) {
    const o = atIn(f, [0, k * (y + 0.008), 0])
    const p = (i: number, j: number) => atIn({ ...f, o }, [i * (x + 0.008), 0, j * wide / 2])
    s.quad(p(-1, k), p(1, k), p(1, -k), p(-1, -k), mul(f.y, k), packing, STUFF.tape)
    const side = atIn(f, [k * (x + 0.008), y - down / 2 + 0.008, 0])
    strip(s, { o: side, x: f.y, y: mul(f.z, k), z: mul(f.x, k) }, down, wide, 'left')
  }
}

/** A short length of bent steel, pressed into a page at either end. */
export function staple(s: Sink, f: Frame) {
  const p = (k: number, z: number) => atIn(f, [0.12 * k, 0.018 * k, z])
  const wire = (a: V3, b: V3) => rod(s, a, b, 0.012, hex(0x88898f), STUFF.metal, 5)
  wire(p(-1, 0.025), p(1, 0.025))
  for (const k of [-1, 1]) wire(p(k, 0.025), p(k, -0.01))
}
