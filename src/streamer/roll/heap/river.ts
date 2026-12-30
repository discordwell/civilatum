import { dice, hex, turned, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { floor } from '../course'
import { point, spotAt } from '../model'
import { face, puff } from '../props/kit'
import { PALE, STUFF, type Course } from '../types'

/** The water stands this far under the way. The ox and the wagon stand in it. */
const DEEP = 3.19
/** Where it runs over its edge, and where it begins. */
const LIP = 51.6, HEAD = 72.5
const ROUND = 3.4
/** The bank lies on the basket's rim, and inside the wires its bed goes down to the bottom: how far out, how high. */
const RIM = { out: 21.95, up: -0.86 }, BED = { out: 19.1, up: -7 }
const deep = hex(0x10c3de), shallow = hex(0x62e3e6), bright = hex(0x35d3e4), sand = hex(0xf3cd90), earth = [0xc08a5c, 0xa06a48, 0x7d5344].map(hex), foam = hex(0xf4feff)

/** The river comes down the trail between two banks and falls over its own edge into the bin. */
export function river(m: Sink, c: Course) {
  const at = (x: number, z: number, h = 0) => point(c, x, floor(c, x) - DEEP + h, z)
  const wide = 0.58
  // Half of its outline, from the edge up to the middle of its round head: along the way, and how much of its breadth.
  const steps = [...Array.from({ length: 12 }, (_, i) => [LIP + (i / 12) * (HEAD - ROUND - LIP), 1]),
    ...Array.from({ length: 8 }, (_, i) => [HEAD - ROUND + ROUND * Math.sin(i / 7 * Math.PI / 2), Math.cos(i / 7 * Math.PI / 2)])]
  const edge = ([x, k]: number[], side: number, inset = 0) =>
    0.5 + k * ((side > 0 ? RIM.out - wide - c.shape.rad(x) : -4.1) - 0.5) - side * inset * k
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i]
    const strip = (from: (p: number[]) => number, to: (p: number[]) => number, tint = deep) =>
      m.quad(at(a[0], from(a)), at(a[0], to(a)), at(b[0], to(b)), at(b[0], from(b)), [0, 1, 0], tint, STUFF.water)
    strip((p) => edge(p, -1), (p) => edge(p, 1, 0.42))
    strip((p) => edge(p, 1, 0.42), (p) => edge(p, 1), shallow)
  }
  const shore = [...steps.map((p) => [p[0], edge(p, 1)]), ...steps.slice(0, -1).reverse().map((p) => [p[0], edge(p, -1)])]
  const banks = shore.map(([x, z], i) => {
    const p = shore[Math.max(0, i - 1)], q = shore[Math.min(shore.length - 1, i + 1)]
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]]
    const k = wide / Math.hypot(dx, dz)
    const out: [number, number] = [x - dz * k, z + dx * k]
    const up = 0.13 + dice(i + 4) * 0.09
    const a = c.shape.bearing(out[0]), r = c.shape.rad(out[0]) + out[1]
    return { wet: at(x, z, -0.1), brim: at(x - dz * k * 0.16, z + dx * k * 0.16, up), top: at(...out, up * 0.8),
      seam: at(...out, -0.42 - dice(i) * 0.24), foot: spotAt([a, r - 0.26, RIM.up]), bed: spotAt([a, Math.min(r, BED.out), BED.up]) }
  })
  for (let i = 1; i < banks.length; i++) {
    const a = banks[i - 1], b = banks[i]
    face(m, a.wet, a.brim, b.brim, b.wet, sand, STUFF.sand)
    face(m, a.brim, a.top, b.top, b.brim, sand, STUFF.sand)
    // Layers of earth, each a step further in.
    face(m, a.top, a.seam, b.seam, b.top, earth[0], PALE)
    face(m, a.seam, a.foot, b.foot, b.seam, earth[1], PALE)
    face(m, a.foot, a.bed, b.bed, b.foot, earth[2], PALE)
  }
  falls(m, c, at, edge([LIP, 1], -1), edge([LIP, 1], 1))
}

/** A sheet bent over the edge, here a little further out and there a little less, and foam where it lands. */
function falls(m: Sink, c: Course, at: (x: number, z: number, h?: number) => V3, from: number, to: number) {
  const bow = [[0, 0], [0.42, -0.05], [0.78, -0.27], [1, -0.72], [1.1, -1.4], [1.14, -2.9], [1.2, -6.4]]
  const n = 7
  // The wires stand closer the further down it goes.
  const inside = (z: number, h: number) =>
    Math.min(z, BED.out + 0.4 * (floor(c, LIP) - DEEP + h - BED.up) - c.shape.rad(LIP))
  const p = (i: number, j: number) =>
    at(LIP - bow[j][0] * (0.86 + dice(i + 3) * 0.34), inside(from + (to - from) * i / n, bow[j][1]), bow[j][1])
  for (let i = 0; i < n; i++) {
    for (let j = 1; j < bow.length; j++)
      face(m, p(i, j - 1), p(i, j), p(i + 1, j), p(i + 1, j - 1), j < 2 ? deep : bright, STUFF.water)
    const o = at(LIP - 1.3, inside(from + (to - from) * (i + 0.5) / n, -3.8), -2.85)
    puff(m, turned(o, c.shape.bearing(LIP)), [0.62 + 0.2 * dice(i), 0.4 + 0.2 * dice(i + 9), 0.82], foam, 7)
  }
  // Two stones hold the ends of the banks.
  for (const z of [from - 0.1, to + 0.15])
    puff(m, turned(at(LIP - 0.1, z, -0.2), c.shape.bearing(LIP), 0.2),
      [0.66, 0.66, 0.58], hex(0xa9a4b4), 8, STUFF.stone)
}
