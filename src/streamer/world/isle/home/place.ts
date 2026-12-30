import { along, atIn, box, hex, mul, tube, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, lathe, line, oak, puff, red, sides, teal, violet, white } from '../../../roll/props/kit'
import { oakTree } from '../../things'
import { STUFF, type Prop, type Site } from '../../types'
import { TABLE } from './who'

// What stands there for good: the table under its tree, a quilt on the grass, two poles with bunting between them, and in the tree the lamps.

export const TREE = { x: 1.6, z: -6.3, size: 1.42 } as const
const POLES = [[-8.6, 3.3], [8.9, 3.5]] as const, TOP = 6.3
/** What is left of six games: each patch is a little lighter or darker than the last of its colour. */
const quilt = [0x8a4038, 0x3f6a6c, 0xb08444, 0xbfae8c, 0x65557a, 0x5f7a50, 0xa86048].map(hex)
const linen = hex(0xe8d6b4)
const LAMPS = [0xffb53a, 0xff6a4a, 0xffd65a, 0xff8fa0, 0xffb53a, 0x8fe0b0, 0xffd65a].map(hex)
/** Paper lanterns: where each hangs from the tree, measured from the middle of the table, and how large it is. */
const HANGS: readonly (readonly [x: number, y: number, z: number, r: number])[] = [
  [-3.1, 4.8, -2.2, 0.4], [-1.2, 4.3, -1.3, 0.3], [0.6, 4.9, -1.1, 0.46], [2.5, 4.3, -1.6, 0.34], [4.4, 4.9, -2.1, 0.42], [1.6, 3.95, -2.1, 0.26], [-2.1, 5.5, -2.8, 0.34],
]
/** From the tree to each pole a string of bulbs: from, to, how deep it hangs, how many. */
const STRINGS: readonly (readonly [from: V3, to: V3, deep: number, n: number])[] = [
  [[0.2, 6.2, -4.4], [POLES[0][0], TOP, POLES[0][1]], 1.25, 16], [[3.0, 6.2, -4.4], [POLES[1][0], TOP, POLES[1][1]], 1.1, 13],
]
const hung = ([a, b, deep]: (typeof STRINGS)[number], u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - deep * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]

/** By day they are paper and glass; `lit` they are the only light there is. */
function lamps(s: Sink, lit: boolean): void {
  HANGS.forEach(([x, y, z, r], i) => {
    const f = turned([x, y, z], i), c = LAMPS[i]!
    line(s, f, [0, r * 0.8, 0], [0, 1.1 + (i % 3) * 0.3, 0], 0.015, ink, 3)
    if (lit) {
      // Brightest in its middle, as paper is round a flame.
      const warm: RGB = [c[0] * 1.5, c[1] * 1.3, c[2] * 1.1]
      puff(s, f, [r, r * 0.86, r], warm, r > 0.35 ? 12 : 9, STUFF.glow, 6)
    } else puff(s, f, [r, r * 0.86, r], c, r > 0.35 ? 12 : 9, STUFF.paper, 6)
    for (const k of sides) lathe(s, at(f, [0, k * r * 0.8, 0]), [[-0.03, r * 0.42], [0.03, r * 0.42]], ink, 7, 0, k > 0 ? 'top' : 'none')
  })
  for (const w of STRINGS) {
    tube(s, along(Array.from({ length: 9 }, (_, i) => hung(w, i / 8)), () => 0.018, [0, 1, 0]), { c: ink, segs: 3, caps: false })
    for (let i = 0; i < w[3]; i++) {
      const o = hung(w, (i + 0.7) / (w[3] + 0.4))
      puff(s, turned([o[0], o[1] - 0.12, o[2]], 0), [0.08, 0.105, 0.08], lit ? [1.7, 1.25, 0.6] : white, 4, lit ? STUFF.glow : STUFF.gloss, 3)
    }
  }
}
export const LIGHTS: Readonly<Record<'on' | 'off', Prop>> = {
  // `solid`: nothing of them goes thin before him.
  on: { id: 'home lamps lit', draw: (s) => lamps(s, true), solid: () => {}, seen: 420 }, off: { id: 'home lamps', draw: (s) => lamps(s, false), solid: () => {}, seen: 190 },
}
/** Where the light comes from that lies on the table and on their faces: high up at both ends, and over the road's side of it (Actor.shines). None of them so near that something white in it is only white. */
export const SHINES = [{ at: [-11, 5.5, -0.3], way: [1, 0], reach: 15 }, { at: [11.6, 5.5, -0.3], way: [-1, 0], reach: 15 }, { at: [-3, 5.4, 8], way: [0, -1], reach: 13 }, { at: [2.6, 5.4, 8], way: [0, -1], reach: 13 }] as const

function cloth(s: Sink, f: Frame): void {
  const { long, wide, high } = TABLE
  block(s, at(f, [0, high - 0.05, 0]), [long, 0.05, wide], linen, 0.03, STUFF.cloth)
  for (const x of [-0.86, 0, 0.86]) for (const z of sides) line(s, f, [x * long, 0, z * wide * 0.72], [x * long, high - 0.08, z * wide * 0.66], 0.075, oak, 6)
  // It hangs down in waves, red and white.
  const n = 36
  for (const z of sides) for (let i = 0; i < n; i++) {
    const x = (u: number): number => -long + (2 * long * u) / n, out = (u: number): number => z * (wide + 0.03 + 0.045 * Math.sin(u * 1.9 + z))
    const deep = 0.36 + 0.07 * (i % 2)
    const [a, b] = [i, i + 1], p: V3[] = [[x(a), high - 0.01, z * wide], [x(b), high - 0.01, z * wide], [x(b), high - deep, out(b)], [x(a), high - deep, out(a)]].map((q) => atIn(f, q as unknown as V3))
    s.quad(...(z > 0 ? [p[3]!, p[2]!, p[1]!, p[0]!] as const : [p[0]!, p[1]!, p[2]!, p[3]!] as const), [0, 0.1, z], i % 2 ? red : white, STUFF.cloth)
  }
  for (const k of sides) for (let i = 0; i < 6; i++) box(s, at(f, [k * (long + 0.012), high - 0.2, -wide + (i + 0.5) * (wide / 3)]), [0.012, 0.17 + 0.03 * (i % 2), wide / 6], i % 2 ? white : red, STUFF.cloth)
}

export function place(site: Site): Frame {
  const y = site.land(TABLE.x, TABLE.z), f = turned([TABLE.x, y, TABLE.z], 0)
  const ground = (x: number, z: number, up: number): V3 => [TABLE.x + x, site.land(TABLE.x + x, TABLE.z + z) + up, TABLE.z + z]
  site.put(oakTree, TABLE.x + TREE.x, TABLE.z + TREE.z, { yaw: 2.2, size: TREE.size })
  // A quilt, each patch from something else: nobody had a carpet as large as that.
  site.draw((s) => {
    const [cx, cz, k] = [19, 10, 1.06]
    for (let i = 0; i < cx; i++) for (let j = 0; j < cz; j++) {
      const [x, z] = [(i - cx / 2) * k, (j - cz / 2 + 0.35) * k], c = mul(quilt[(i * 3 + j * 5 + ((i * j) % 3)) % quilt.length]!, 0.78 + 0.18 * (((i * 7 + j * 11) % 5) / 4))
      const p = (u: number, v: number, up = 0.045): V3 => ground(x + u * k, z + v * k, up)
      s.quad(p(0, 1), p(1, 1), p(1, 0), p(0, 0), [0, 1, 0], c, STUFF.cloth)
      // Its seam.
      const e = 0.016
      for (const [a, b] of [[[0, 0], [1, 0]], [[0, 0], [0, 1]]] as const) s.quad(p(a[0] - (b[1] ? e : 0), b[1] || e, 0.052), p(b[0] + (b[1] ? e : 0), b[1] || e, 0.052), p(b[0] + (b[1] ? e : 0), b[1] ? 0 : -e, 0.052), p(a[0] - (b[1] ? e : 0), b[1] ? 0 : -e, 0.052), [0, 1, 0], [0.78, 0.68, 0.5], STUFF.cloth)
    }
  }, { seen: 230 })
  site.draw((s) => cloth(s, f), { solid: true, floor: 'wood' })
  site.draw((s) => {
    for (const [x, z] of POLES) {
      const foot = ground(x, z, 0)
      line(s, turned(foot, 0), [0, 0, 0], [0, TOP + y - foot[1] + 0.25, 0], 0.09, white, 7)
      puff(s, turned([foot[0], y + TOP + 0.3, foot[2]], 0), [0.16, 0.16, 0.16], gold, 8, 1)
    }
  }, { solid: true, floor: 'wood' })
  // Between them the bunting there has been from the beginning; it hangs over whoever sits down.
  site.draw((s) => {
    const n = 22, [a, b] = [POLES[0], POLES[1]]
    const p = (u: number): V3 => atIn(f, [a[0] + (b[0] - a[0]) * u, TOP - 3 * u * (1 - u), a[1] + (b[1] - a[1]) * u])
    tube(s, along(Array.from({ length: 13 }, (_, i) => p(i / 12)), () => 0.02, [0, 1, 0]), { c: white, segs: 3, caps: false })
    for (let i = 0; i < n; i++) {
      const [l, r] = [p((i + 0.08) / n), p((i + 0.92) / n)], c = [red, gold, teal, violet][i % 4]!
      const tip: V3 = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 - 0.62, (l[2] + r[2]) / 2 + 0.05]
      s.room(6)
      for (const [q, z] of [[[l, tip, r], 1], [[l, r, tip], -1]] as const) for (const v of q) s.corner(v[0], v[1], v[2], 0, 0, z, c, STUFF.cloth)
    }
  }, { seen: 200 })
  return f
}
