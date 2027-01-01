import { add, cross, dice, mix3, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { between, cap, DARK, each, GREY, hewn, HONEY, MOSS, moss, once, paler, pole, ROCK, SILVER, skin, stone } from '../hut/timber'
import { POST, SPRING } from './plan'

// What somebody has left here at noon and will come back for: a scythe hung up on a post, and its whetstone in a cow's horn; and the spring he drinks from.

const STEEL: RGB = [0.62, 0.64, 0.67], BRIGHT: RGB = [0.8, 0.81, 0.82], RUST: RGB = [0.33, 0.24, 0.19], ASH: RGB = [0.6, 0.49, 0.34], WORN: RGB = [0.68, 0.57, 0.4], HORN: RGB = [0.56, 0.47, 0.35], LEATHER: RGB = [0.26, 0.17, 0.11]

/** A line through points as soft as a bent stick. */
function bent(p: readonly V3[], n: number): V3[] {
  return Array.from({ length: n + 1 }, (_, q) => {
    const x = (q / n) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)), u = x - i, [a, b, c, d] = [p[Math.max(0, i - 1)]!, p[i]!, p[i + 1]!, p[Math.min(p.length - 1, i + 2)]!]
    return [0, 1, 2].map((k) => b[k]! + 0.5 * u * (c[k]! - a[k]! + u * (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]! + u * (3 * (b[k]! - c[k]!) + d[k]! - a[k]!)))) as unknown as V3
  })
}
/** Something round along a line: how thick it is, and its colour, at each part of it. */
export function limb(s: Sink, line: readonly V3[], r: (u: number) => number, c: RGB | ((u: number) => RGB), stuff: number, sides = 9): void {
  let x = unit(cross(sub(line[1]!, line[0]!), Math.abs(unit(sub(line[1]!, line[0]!))[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]))
  const n = line.length - 1, rows = line.map((o, i) => {
    const t = unit(sub(line[Math.min(n, i + 1)]!, line[Math.max(0, i - 1)]!))
    x = unit(add(x, t, -(x[0] * t[0] + x[1] * t[1] + x[2] * t[2])))
    const z = cross(x, t), k = r(i / n)
    return Array.from({ length: sides }, (_, j): V3 => { const a = -(j / sides) * Math.PI * 2; return add(add(o, x, Math.cos(a) * k), z, Math.sin(a) * k) })
  })
  skin(s, rows, typeof c === 'function' ? (i) => c(i / n) : c, stuff)
  const end = typeof c === 'function' ? [c(0), c(1)] as const : [c, c] as const
  cap(s, [...rows[0]!].reverse(), unit(sub(line[0]!, line[1]!)), end[0], stuff)
  cap(s, rows[n]!, unit(sub(line[n]!, line[n - 1]!)), end[1], stuff)
}

/** The blade: its back from the heel to the point, and how broad it is. It is hammered thin, and its edge is as bright as the day it was whetted. */
function scythe(s: Sink, f: Frame): void {
  const at = (x: number, y: number, z: number): V3 => add(add(add(f.o, f.x, x), f.y, y), f.z, z)
  const back = bent([[-0.5, 0, 0], [1.9, 1.25, 0.1], [5.2, 1.55, 0.12], [8.4, 0.35, 0.05], [10.8, -2, -0.1], [12, -4.5, -0.3]], 26), n = back.length - 1
  const rows = back.map((o, i) => {
    const u = i / n, t = unit(sub(back[Math.min(n, i + 1)]!, back[Math.max(0, i - 1)]!)), down: V3 = [t[1], -t[0], 0], w = 1.55 * Math.min(1, 0.55 + u * 3) * (1 - u ** 3.2) + 0.04, dent = 0.02 * Math.sin(i * 2.4)
    // Round it: the rib along its back, the flat of it, its edge, and back on the other side.
    const p = (d: number, z: number): V3 => at(o[0] + down[0] * d, o[1] + down[1] * d, o[2] + z)
    return [p(-0.1, 0), p(-0.02, 0.17), p(0.2, 0.15), p(0.28, 0.05), p(w * 0.6, 0.03 + dent), p(w * 0.86, 0.02), p(w, 0), p(w * 0.86, -0.02), p(w * 0.3, -0.05 + dent), p(0, -0.1)]
  })
  // Whetted every hour it has no rust on it but along its rib.
  skin(s, rows, (_, k) => (k >= 5 && k <= 7 ? BRIGHT : k < 2 ? mix3(STEEL, RUST, 0.35) : STEEL) as RGB, ALP.tin)
  // Its handle hangs from the heel down along the post, with two grips.
  const stick = bent([[-0.7, 0.25, 0], [-0.75, -3.6, 0.35], [-0.35, -9, 0.75], [0.2, -14, 0.7], [0.1, -19.4, 0.2]].map((q) => at(q[0]!, q[1]!, q[2]!)), 22)
  limb(s, stick, (u) => 0.33 + 0.05 * Math.sin(u * 17), (u) => mix3(ASH, WORN, Math.max(0, 1 - Math.abs(u - 0.62) * 6, 1 - Math.abs(u - 0.9) * 8)) as RGB, ALP.beam)
  for (const [i, k] of [[13, 1], [20, -1]] as const) limb(s, [stick[i]!, add(add(stick[i]!, f.x, 1.5 * k), f.z, 0.5), add(add(add(stick[i]!, f.x, 2.1 * k), f.z, 0.6), f.y, 0.75)], () => 0.27, WORN, ALP.beam, 8)
  // An iron ring and a wedge hold the two together.
  limb(s, [at(-0.75, -0.55, 0), at(-0.72, 0.45, 0)], () => 0.47, RUST, ALP.iron, 12)
}

/** The post, what hangs on it, and what grows at its foot. */
export function post(site: Site): void {
  const { at: [x, z], yaw } = POST, y = site.land(x, z), f = turned([x, y, z], yaw)
  const g = between([x, y - 1.5, z], [x + 0.35, y + 21.5, z - 0.2], f.z), wood = (s: Sink): void => pole(s, g.f, { half: g.half, r: [0.98, 0.74], c: SILVER, seed: 12, sides: 13, crook: 0.4, knots: 7, every: 1.8, end: HONEY })
  once(site, 'post', g.f.o, g.yaw, g.roll, wood, { solid: true, floor: 'wood', seen: 480 })
  site.draw((s) => {
    const peg = (h: number, long: number): V3 => { const o: V3 = add([x, y + h, z], f.z, 0.55), e = add(add(o, f.z, long), [0, 1, 0], long * 0.25); limb(s, [o, e], (u) => 0.2 - 0.03 * u, each(HONEY, h), ALP.beam, 8); return add(o, f.z, long * 0.62) }
    // It hangs with its blade out to one side, over the grass, where the sun is.
    scythe(s, { ...f, o: add(peg(19.6, 1.5), [0, 1, 0], 0.4) })
    // The horn has water in it, and the stone stands in that.
    const hook = peg(8.2, 1.1), low = add(hook, [0, 1, 0], -1.5), side = f.x
    limb(s, bent([add(low, side, -0.1), add(add(low, side, 0.05), [0, 1, 0], -1.5), add(add(low, side, 0.5), [0, 1, 0], -2.9), add(add(low, side, 1.35), [0, 1, 0], -3.9)], 12), (u) => 0.62 * (1 - u) ** 0.72 + 0.03, (u) => mix3(HORN, DARK, u * u * 0.8) as RGB, ALP.horn, 14)
    limb(s, [add(low, [0, 1, 0], 0.02), add(low, [0, 1, 0], 0.03)], () => 0.52, [0.07, 0.07, 0.06], ALP.soil, 14)
    limb(s, bent([add(low, [0, 1, 0], -0.4), add(add(low, side, 0.12), [0, 1, 0], 0.6), add(add(low, side, 0.3), [0, 1, 0], 1.5)], 6), (u) => 0.24 * Math.sin(0.5 + u * 2.2), [0.36, 0.38, 0.38], ALP.rock, 8)
    for (const k of [-1, 1]) limb(s, bent([add(low, side, 0.5 * k), add(add(low, side, 0.4 * k), [0, 1, 0], 0.9), hook], 6), () => 0.07, LEATHER, ALP.wool, 6)
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r = 1.1 + 0.4 * dice(i), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; moss(s, turned([px, site.land(px, pz) + 0.02, pz], a), 0.5 + 0.4 * dice(i + 4), 0.22, i, paler(MOSS, 0.9 + 0.3 * dice(i))) }
  }, { seen: 480 })
}

/** A block of rock the hill has let go of a long time ago, a bowl hollowed out in it, and into that water runs down a split log, and over its lip into the grass. */
export function spring(site: Site): void {
  const { at: [x, z], yaw } = SPRING, y = site.land(x, z), f = turned([x, y, z], yaw), p = (a: number, b: number, c: number): V3 => add(add([x, y + b, z], f.x, a), f.z, c)
  const basin = (s: Sink, fine: number): void => {
    // From outside over the rim into the bowl.
    const rows = [[1.06, -0.7], [1.08, 0.5], [1.02, 1.7], [0.94, 2.5], [0.84, 2.72], [0.74, 2.62], [0.68, 2.2], [0.56, 1.5], [0.3, 1.2], [0.02, 1.15]].map(([k, h], i) => Array.from({ length: fine }, (_, j): V3 => {
      const a = -(j / fine) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), q = 1 + (i < 5 ? 0.12 : 0.05) * Math.sin(a * 3 + 1) + (i < 5 ? 0.07 : 0.02) * Math.sin(a * 7 + i), box = 1 / Math.max(Math.abs(c), Math.abs(d)) ** 0.45
      // One lip of it is worn down: there it runs over.
      const lip = Math.max(0, 1 - Math.abs(a + 0.35) * 2.6) * (i > 2 && i < 6 ? 0.42 : 0)
      return p(c * 4.1 * k! * q * box, h! - lip + (i < 5 ? 0.16 * Math.sin(a * 5 + i * 2) : 0), d * 2.9 * k! * q * box)
    }))
    skin(s, rows, (i, j) => (i > 4 ? mix3(ROCK, [0.12, 0.15, 0.12], 0.55 + 0.2 * dice(j)) : mix3(paler(ROCK, 0.85 + 0.3 * dice(i * 9 + j)), MOSS, i < 2 ? 0.6 * dice(j * 3 + i) : 0.25 * dice(j + i * 5))) as RGB, ALP.rock)
  }
  once(site, 'spring', [x, y, z], yaw, 0, (s) => basin(s, 36), { solid: (s) => basin(s, 14), floor: 'stone', seen: 300 })
  site.draw((s) => {
    for (const [a, b, c, r, n] of [[-6.4, 0.6, -2.2, 2.9, 3], [-5, 0.3, 3.1, 1.7, 8], [4.6, 0, -3, 1.3, 5], [-8.8, 1.6, 0.6, 2.4, 11]] as const) stone(s, turned(p(a, b + (site.land(p(a, 0, c)[0], p(a, 0, c)[2]) - y), c), n), [r, r * 0.72, r * 0.86], (i) => mix3(paler(ROCK, 0.85 + 0.25 * dice(i + n)), MOSS, i < 3 ? 0.45 : 0.15) as RGB, n, { fine: 16, flat: 10 })
  }, { solid: true, floor: 'stone', seen: 300 })
  site.draw((s) => {
    // The log that brings it.
    const from = p(-7.4, 4.4, -0.2), to = p(-1.7, 3.55, 0), way = unit(sub(to, from)), side = f.z, up = unit(cross(side, way)), n = 10
    const half = (r: number, flip: boolean): V3[][] => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: 9 }, (_, j): V3 => { const a = Math.PI * (flip ? 1 - j / 8 : j / 8), o = mix3(from, to, i / n); return add(add(o, side, Math.cos(a) * r), up, -Math.sin(a) * r + 0.04 * Math.sin(i * 2.1 + j)) }))
    const [out, in_] = [half(0.62, false), half(0.44, true)]
    skin(s, out, each(GREY, 4), ALP.beam, false)
    skin(s, in_, [0.17, 0.15, 0.12], ALP.beam, false)
    for (const k of [0, 8]) skin(s, out.map((r, i) => [r[k]!, in_[i]![8 - k]!]), each(SILVER, k), ALP.cut, false)
    hewn(s, { o: p(-3.6, 1.6, 0), x: [0, 1, 0], y: f.z, z: f.x }, { half: [2, 0.24, 0.3], c: GREY, seed: 5, every: 1.2 })
    // Water: a skin on the bowl, a rope of it out of the log, and a thin one over the lip.
    const WATER: RGB = [0.2, 0.29, 0.3]
    s.room(24 * 3)
    for (let j = 0; j < 24; j++) for (const k of [-1, j + 1, j]) { const a = (k / 24) * Math.PI * 2, q = k < 0 ? p(0, 2.3, 0) : p(Math.cos(a) * 3, 2.3, Math.sin(a) * 2.15); s.corner(q[0], q[1], q[2], 0, 1, 0, WATER, ALP.dew) }
    limb(s, bent([add(to, up, -0.36), p(-1.2, 3.1, 0), p(-0.95, 2.3, 0)], 7), (u) => 0.2 - 0.05 * u, [0.36, 0.46, 0.5], ALP.dew, 8)
    limb(s, bent([p(3.1, 2.3, 1.05), p(4.2, 2.12, 1.4), p(4.65, 1, 1.55), p(4.8, -0.1, 1.6)], 8), (u) => 0.14 + 0.06 * u, [0.34, 0.44, 0.47], ALP.dew, 7)
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 4.4 + 1.6 * dice(i), o = p(Math.cos(a) * r, 0, Math.sin(a) * r * 0.75); moss(s, turned([o[0], site.land(o[0], o[2]) + 0.05, o[2]], a), 0.6 + 0.7 * dice(i + 3), 0.3 + 0.2 * dice(i), i, paler(MOSS, 0.8 + 0.5 * dice(i + 7))) }
  }, { seen: 260 })
}
