import { cross, hex, sub, unit } from '../../../deadwatch/ending/mesh'
import { STUFF, type RGB, type Sink, type V3 } from '../../types'
import { BEAT, HALF, LONG, on, point, WALL } from './line'

const a = hex(0xc8452f), b = hex(0xf3e6c8), c = hex(0x2f4a78)
const ACROSS = [-3.3, -2.6, -1.8, -0.9, 0, 0.9, 1.8, 2.6, 3.3]
export function rug(s: Sink): void {
  const quad = (p: V3, q: V3, r: V3, t: V3, tint: RGB, stuff: number): void => {
    let n = unit(cross(sub(q, p), sub(t, p)))
    if (n[1] < 0) n = [-n[0], -n[1], -n[2]]
    s.quad(p, q, r, t, n, tint, stuff)
  }
  for (let i = 0; i < LONG * 2; i++) {
    const [s0, s1] = [i / 2, i / 2 + 0.5]
    const beat = (s0 % BEAT) / BEAT
    const tint = beat < 0.16 ? b : Math.floor(s0) % 2 ? a : c
    for (let k = 1; k < ACROSS.length; k++) quad(point(s0 + 1e-6, ACROSS[k - 1]!), point(s0 + 1e-6, ACROSS[k]!), point(s1 - 1e-6, ACROSS[k]!), point(s1 - 1e-6, ACROSS[k - 1]!), tint, STUFF.cloth)
    const { wall } = on(s0 + 0.25), side = Math.sign(wall)
    if (Math.abs(wall) > 0.25) for (let k = 0; k < 3; k++) {
      const [u0, u1] = [(HALF + (k * WALL) / 3) * side, (HALF + ((k + 1) * WALL) / 3) * side]
      quad(point(s0, u0), point(s0, u1), point(s1, u1), point(s1, u0), hex(0x2b2c3a), STUFF.matt)
    }
  }
}
