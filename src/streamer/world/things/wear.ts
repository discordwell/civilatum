import { atIn, dice, hex, mul, type Frame, type RGB, type Sink } from '../../deadwatch/ending/mesh'
import { tri } from '../../roll/props/kit'
import { STUFF } from '../types'

// Marks on the xy face of a part, looking down +z.
export function screw(s: Sink, f: Frame, x: number, y: number, r: number) {
  const p = (u: number, v: number, z: number) => atIn(f, [x + r * u, y + r * v, r * z])
  const cap = (i: number) => p(Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4), 0.1)
  const dark = hex(0x422f35)
  for (let i = 0; i < 8; i++) {
    const c = i < 4 ? hex(0x77666a) : hex(0xe2d5bb)
    tri(s, cap(i), cap(i + 1), p(0, 0, 0.25), f.z, c, STUFF.metal)
  }
  s.quad(p(-0.7, -0.32, 0.27), p(0.7, 0.1, 0.27), p(0.7, 0.35, 0.27), p(-0.7, -0.07, 0.27),
    f.z, dark, STUFF.metal)
}

/** A two-colour label with a serrated tear. The top layer of ink has lifted off the paper. */
export function sticker(s: Sink, f: Frame, size: number, colour: RGB, seed: number) {
  const p = (x: number, y: number, z = 0) => atIn(f, [x * size, y * size, z + 0.008])
  const white = hex(0xe8dec5)
  const tear = (i: number) => 0.35 - i * 0.046 + 0.17 * dice(seed + i)
  for (let i = 0; i < 8; i++) {
    const a = i * 0.08 - 0.32, b = a + 0.08
    s.quad(p(-0.5, a), p(tear(i), a), p(tear(i + 1), b), p(-0.5, b), f.z, white, STUFF.paper)
    if (i && i < 7) {
      const c = i < 3 ? mul(colour, 0.72) : colour
      s.quad(p(-0.43, a, 0.005), p(tear(i) - 0.08, a, 0.005), p(tear(i + 1) - 0.08, b, 0.005),
        p(-0.43, b, 0.005), f.z, c, STUFF.paper)
    }
  }
  for (const x of [-0.34, -0.2]) {
    s.quad(p(x, -0.135, 0.009), p(x + 0.09, -0.135, 0.009), p(x + 0.23, 0.13, 0.009),
      p(x + 0.14, 0.13, 0.009), f.z, white, STUFF.paper)
  }
  tri(s, p(-0.5, 0.16, 0.01), p(-0.34, 0.32, 0.01), p(-0.37, 0.19, 0.055), f.z, white, STUFF.paper)
}

/** Flakes come away in splinters along the grain, exposing the plank and a thin edge of primer. */
export function flake(s: Sink, f: Frame, length: number, seed: number) {
  const p = (x: number, y: number) => atIn(f, [x * length, y * length, 0.006])
  const bare = hex(0xb69166), edge = hex(0xe2c598)
  const nick = (i: number) => 0.01 + 0.09 * dice(i + seed)
  for (let i = 0; i < 5; i++) {
    const a = i / 6, b = (i + 1) / 6
    s.quad(p(a, 0), p(b, 0), p(b, nick(i + 1)), p(a, nick(i)), f.z, bare, STUFF.wood)
    tri(s, p(a, nick(i)), p(b, nick(i + 1)), p(a, nick(i) + 0.021), f.z, edge, STUFF.wood)
  }
  tri(s, p(0.83, 0), p(1.24, 0.012), p(0.83, nick(5)), f.z, bare, STUFF.wood)
  tri(s, p(-0.08, 0.14), p(0.27, 0.128), p(-0.03, 0.16), f.z, edge, STUFF.wood)
}
