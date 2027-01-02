import { dice, mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { sheet } from '../../grown'
import { wherever } from './beans'
import { BEDS } from './lay'
import { GOLDEN, leaf, stalk } from './leaves'

// Strawberries, carrots, onions in flower.

const GREEN: RGB = [0.25, 0.43, 0.14], STEM: RGB = [0.46, 0.5, 0.24], RIPE: RGB = [0.72, 0.035, 0.02], WHITE: RGB = [0.78, 0.77, 0.72]
/**
 * A strawberry: its middle is the origin, its stalk is up; `r` half its breadth. The painter sets its seeds. A white shoulder shows how ripe it is not yet.
 */
export function berry(s: Sink, near: 0 | 1 | 2, r: number, seed: number, ripe = 1): void {
  const long = r * (2.1 + 0.4 * dice(seed)), half = long / 2, m = [30, 14, 8][near]!, n = [18, 9, 5][near]!
  sheet(s, (u, v) => {
    // A heart that has grown a little to one side.
    const a = u * Math.PI, w = v ** 0.8, out = r * (Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * w)) ** 0.62 * (1 - 0.36 * rise(0.25, 1, w))) * (v === 1 ? 0 : 1) * (1 + 0.05 * Math.sin(a * 2 + seed) + 0.03 * Math.sin(a * 3 - seed)) * rise(-0.1, 0.12, v), y = half - long * w - 0.12 * r * Math.exp(-((v / 0.1) ** 2))
    return [Math.cos(a) * out + 0.09 * r * w * w, y, Math.sin(a) * out]
  }, { kind: 'berry', net: [m, n], round: true, c: (u, v) => mix3(mix3(WHITE, [0.7, 0.5, 0.16], 0.4), RIPE, Math.min(1, ripe * 1.3 * rise(-0.02, 0.24, v + 0.05 * Math.sin(u * 7 + seed)) + (ripe - 1))) })
  if (near === 2) return
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + seed; leaf(s, { kind: 'jagged', at: [Math.cos(a) * 0.04, half - 0.03 * r, Math.sin(a) * 0.04], turn: a, long: r * 0.95, wide: r * 0.24, up: 26 + 20 * dice(seed + i), over: i % 2 ? 24 : -34, shape: (v) => 1 - v ** 1.6, tip: 0, cup: 0.3, c: () => GREEN, net: near ? [2, 1] : [2, 4], seed: i }) }
  stalk(s, [[0, half - 0.05, 0], [0.03, half + r * 0.5, 0], [0.12, half + r * 1.1, 0.03]], () => r * 0.075, STEM, { round: 5 })
}
/** Five round petals and a yellow heart; it looks up. */
export function whiteFlower(s: Sink, near: 0 | 1 | 2, at: V3, seed: number, r = 0.62): void {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + seed; leaf(s, { kind: 'blossom', at: [at[0] + Math.cos(a) * 0.06, at[1], at[2] + Math.sin(a) * 0.06], turn: a, long: r, wide: r * 0.52, up: 24, over: 4, shape: (v) => 0.28 + 0.85 * Math.sin(Math.min(1, v * 1.02) * 2.75), tip: 0.36, cup: 0.35, c: () => WHITE, net: near ? [2, 1] : [4, 4], seed: seed + i, sway: 0.1 }) }
  sheet(s, (u, v) => { const a = u * Math.PI, q = r * 0.27 * Math.sin(v * 1.57); return [at[0] + Math.cos(a) * q, at[1] + 0.07 + r * 0.2 * Math.cos(v * 1.57), at[2] + Math.sin(a) * q] }, { kind: 'blossom', net: near ? [6, 1] : [10, 3], round: true, c: [0.75, 0.55, 0.06], sway: 0.1 })
}
/** So much lower the earth is beside the ridge they stand on, so many metres across it (lay.ts, `dug`). */
const falls = (across: number): number => 1 - (0.5 + 0.5 * Math.cos((Math.min(4.8, Math.abs(across)) / BEDS.berries.apart) * 2 * Math.PI)) ** 0.8
/** A plant of them, six metres across; its x runs along the ridge. Its berries lie in the straw, on their sides and a little sunk in, each with its stalk towards the plant. */
export function strawberry(s: Sink, near: 0 | 1 | 2, seed: number, bears = 4): void {
  const N = [11, 9, 7][near]!
  for (let i = 0; i < N; i++) {
    const own = seed * 17 + i, a = i * GOLDEN + seed, out = 1.1 + 1.5 * dice(own), high = 1.9 + 1.5 * dice(own + 1), end: V3 = [Math.cos(a) * out, high, Math.sin(a) * out], c = mix3(GREEN, [0.4, 0.56, 0.2], 0.7 * dice(own + 2))
    if (near < 2) stalk(s, [[Math.cos(a) * 0.15, -0.1, Math.sin(a) * 0.15], [Math.cos(a) * out * 0.35, high * 0.62, Math.sin(a) * out * 0.35], end], () => 0.06, mix3(STEM, [0.55, 0.3, 0.2], 0.4), { round: near ? 3 : 6, bits: near ? 2 : 4, sway: (u) => 0.16 * u })
    for (const k of [0, 1, -1]) leaf(s, {
      kind: 'jagged', at: end, turn: a + k * 1.7, long: 1.55 * (0.9 + 0.2 * dice(own + k)), wide: 0.72, up: 26, over: -26 - 20 * dice(own + 3 + k), shape: (v) => 1.24 * Math.sin(Math.min(1, v * 0.94 + 0.05) * Math.PI) ** 0.7 * (near ? 1 : 0.95 + 0.08 * Math.sin(v * 27)), tip: 0.12, cup: 0.42, frill: 0.05, many: 5,
      net: near === 2 ? [2, 2] : near ? [2, 4] : [5, 9], seed: own + k, sway: 0.24, c: (u, v) => { const e = 0.86 + 0.2 * v - 0.08 * (1 - Math.abs(u)); return [c[0] * e, c[1] * e, c[2] * e] },
    })
  }
  for (let i = 0; i < bears; i++) {
    const own = seed * 29 + i, a = i * GOLDEN * 1.31 + seed * 2, out = 2.25 + 0.8 * dice(own), r = 0.36 + 0.13 * dice(own + 1), low = r * 0.8 + 0.08 - falls(Math.sin(a) * out), over = 1.35 + 0.5 * dice(own + 2), LIES = 1.05 + 0.25 * dice(own + 4), p = (d: number, y: number): V3 => [Math.cos(a) * d, y, Math.sin(a) * d]
    if (near < 2) stalk(s, [p(0.2, 0.1), p(out * 0.4, over * 0.8), p(out * 0.72, over * 0.62 + low * 0.3), p(out - 1.45 * r, low + 0.85 * r)], () => 0.045, STEM, { round: near ? 3 : 5, bits: near ? 1 : 3 })
    if (i === 3) { whiteFlower(s, near, p(out * 0.62, over + 0.5), own); continue }
    const one = new (s.constructor as new () => Sink)()
    berry(one, near, r, own, [1, 0.95, 0.42, 1, 0.8][i % 5]!)
    lay(s, one, p(out, low), Math.atan2(Math.cos(a), -Math.sin(a)) + 0.5 * (dice(own + 6) - 0.5), LIES, 0.5 * (dice(own + 5) - 0.5))
  }
}
/** Sets down what has been drawn round the origin: turned, nodded and rolled. What the corners of alp/grown.ts know stays as it is. */
export function lay(s: Sink, part: Sink, at: V3, yaw: number, nod = 0, roll = 0, size = 1): void {
  const [cy, sy, cn, sn, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(nod), Math.sin(nod), Math.cos(roll), Math.sin(roll)]
  const turn = (x: number, y: number, z: number): V3 => { const [x1, y1] = [x * cr - y * sr, x * sr + y * cr], [y2, z2] = [y1 * cn - z * sn, y1 * sn + z * cn]; return [x1 * cy - z2 * sy, y2, x1 * sy + z2 * cy] }
  s.room(part.n / 10)
  for (let i = 0; i < part.n; i += 10) {
    const d = part.data, p = turn(d[i]! * size, d[i + 1]! * size, d[i + 2]! * size), n = turn(d[i + 3]!, d[i + 4]!, d[i + 5]!)
    s.corner(at[0] + p[0], at[1] + p[1], at[2] + p[2], n[0], n[1], n[2], [d[i + 6]!, d[i + 7]!, d[i + 8]!], d[i + 9]!)
  }
}

/** A carrot: its orange shoulders stand out of the earth, and over them nine feathers. The earth is y = 0. */
export function carrot(s: Sink, near: 0 | 1 | 2, seed: number): void {
  const r = 0.34 + 0.14 * dice(seed), up = 0.3 + 0.3 * dice(seed + 1), ORANGE: RGB = [0.84, 0.4, 0.06]
  sheet(s, (u, v) => { const a = u * Math.PI, q = r * (v < 0.55 ? Math.sin((v / 0.55) * 1.57) ** 0.85 : 1 - 0.12 * (v - 0.55)) * (1 + 0.04 * Math.sin(a * 3 + seed)); return [Math.cos(a) * q, up + 0.1 - (v < 0.55 ? 0.36 * (1 - Math.cos((v / 0.55) * 1.57)) : 0.36 + (v - 0.55) * 2.6), Math.sin(a) * q] }, { kind: 'root', net: [[22, 12, 6][near]!, [12, 6, 2][near]!], round: true, c: (_, v) => mix3([0.36, 0.36, 0.12], ORANGE, rise(0.12, 0.4, v)) })
  const N = [12, 10, 7][near]!
  for (let i = 0; i < N; i++) {
    const own = seed * 13 + i, a = i * GOLDEN + seed, long = 3.9 + 1.9 * dice(own), bend = 0.5 + 0.9 * dice(own + 1), c = mix3([0.26, 0.44, 0.13], [0.4, 0.58, 0.2], dice(own + 2))
    const at = (u: number): V3 => { const x = 0.1 + bend * long * 0.62 * u * u + 0.3 * u, y = up - 0.05 + long * (u - 0.3 * bend * u * u * u); return [Math.cos(a) * x, y, Math.sin(a) * x] }
    if (near < 2) stalk(s, [at(0), at(0.3), at(0.65), at(1)], (u) => mix(0.075, 0.02, u), STEM, { round: near ? 3 : 5, bits: near ? 1 : 2, sway: (u) => 0.5 * u * u })
    // Feathers of feathers.
    const nodes = [8, 6, 4][near]!
    for (let k = 1; k <= nodes; k++) for (const side of [1, -1]) {
      const u = 0.34 + 0.66 * (k / nodes), o = at(u), w = 1.35 * (1.12 - u) + 0.16, t = a + side * (1.15 - 0.3 * u), sway = 0.5 * u * u
      // From across the path three small feathers for each, and from afar one.
      if (near) { for (const q of near === 1 ? [0, 0.62, -0.62] : [0]) leaf(s, { kind: 'feather', at: o, turn: t + q, long: w * (q ? 0.72 : 1.1), wide: w * (near === 1 ? 0.14 : 0.3), up: 44, over: -6, shape: near === 1 ? (v) => Math.sin(Math.PI * Math.min(1, 0.08 + 0.92 * v ** 0.8)) ** 0.8 : (v) => 0.25 + 1.1 * Math.sin(v * 2.9), tip: 0, c: () => c, net: near === 1 ? [1, 3] : [2, 1], seed: own + k, sway }); continue }
      const d: V3 = [Math.cos(t), 0.55, Math.sin(t)]
      for (let j = 0; j < 3; j++) for (const q of j === 2 ? [0] : [1, -1]) { const e = (j + 0.6) / 3; leaf(s, { kind: 'feather', at: [o[0] + d[0] * w * e, o[1] + d[1] * w * (e - 0.45 * e * e), o[2] + d[2] * w * e], turn: t + q * 0.85, long: w * 0.56 * (1.15 - 0.6 * e), wide: 0.1, up: 40, over: -14, shape: (v) => Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * v ** 0.8)) ** 0.8, tip: 0, cup: 0.5, c: () => c, net: [1, 3], seed: own + j, sway }) }
    }
  }
}
/** An onion in flower: on a hollow stalk with a belly a ball of a hundred and fifty stars, violet. `open`: how far it is, from one that has just burst its skin. */
export function onion(s: Sink, near: 0 | 1 | 2, seed: number, high: number, open = 1): void {
  const blue: RGB = [0.36, 0.48, 0.3], lean = 1.3 * (dice(seed) - 0.5), way = (u: number): V3 => [lean * u * u, high * u, 0.8 * (dice(seed + 1) - 0.5) * u * u], top = way(1), R = (0.98 + 0.2 * dice(seed + 2)) * (0.45 + 0.55 * open)
  stalk(s, [way(-0.02), way(0.15), way(0.3), way(0.45), way(0.7), way(1)], (u) => 0.13 + 0.15 * Math.exp(-(((u - 0.32) / 0.17) ** 2)) - 0.03 * u, (u) => mix3(blue, [0.45, 0.52, 0.3], u), { round: [9, 6, 3][near]!, bits: near ? 1 : 2, sway: (u) => 0.5 * u * u })
  for (let i = 0; i < (near === 2 ? 2 : 4); i++) { const a = i * GOLDEN + seed, l = 5 + 2.4 * dice(seed + i * 3), p = (u: number): V3 => [Math.cos(a) * (0.15 + l * 0.46 * u * u), l * (u - 0.36 * u ** 4), Math.sin(a) * (0.15 + l * 0.46 * u * u)]; stalk(s, [p(0), p(0.33), p(0.66), p(1)], (u) => 0.17 * (1 - u ** 3) + 0.01, blue, { round: near ? 4 : 7, bits: near ? 1 : 3, sway: (u) => 0.3 * u * u }) }
  const N = [150, 70, 62][near]!, violet: RGB = [0.5, 0.3, 0.62], rose: RGB = [0.68, 0.5, 0.74]
  const o: V3 = [top[0], top[1] + 0.5, top[2]]
  // From afar the same stars, fewer and larger, and between them the dark of its middle.
  if (near === 2) sheet(s, (u, v) => { const a = u * Math.PI, q = Math.sin(v * Math.PI) * R * 0.72; return [o[0] + Math.cos(a) * q, o[1] + Math.cos(v * Math.PI) * R * 0.72, o[2] + Math.sin(a) * q] }, { kind: 'blossom', net: [7, 4], round: true, c: [0.29, 0.18, 0.36], sway: 0.5 })
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, q = Math.sqrt(1 - y * y), a = i * GOLDEN + seed, d: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], r = R * (0.86 + 0.18 * dice(seed + i)), p: V3 = [o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r], c = mix3(mix3([0.46, 0.44, 0.42], violet, open), rose, dice(seed + i * 3)), k = [0.2, 0.3, 0.3][near]! * (0.5 + 0.5 * open)
    const x: V3 = Math.abs(y) > 0.9 ? [1, 0, 0] : [-Math.sin(a), 0, Math.cos(a)], z: V3 = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]]
    // Six petals: three narrow strips across each other, bent up at their ends.
    for (let j = 0; j < (near === 1 ? 2 : 3); j++) { const b = (j / (near === 1 ? 2 : 3)) * Math.PI + i, g: V3 = [x[0] * Math.cos(b) + z[0] * Math.sin(b), x[1] * Math.cos(b) + z[1] * Math.sin(b), x[2] * Math.cos(b) + z[2] * Math.sin(b)], h: V3 = [d[1] * g[2] - d[2] * g[1], d[2] * g[0] - d[0] * g[2], d[0] * g[1] - d[1] * g[0]]
      sheet(s, (u, v) => { const e = v * 2 - 1, w = (near === 2 ? 0.34 * (1 - e * e) : 0.36 * (1 - 0.7 * e * e)) * k * u, l = 0.12 * e * e; return [0, 1, 2].map((m) => p[m]! + g[m]! * e * k + h[m]! * w + d[m]! * l) as unknown as V3 }, { kind: 'blossom', net: [1, 2], c, sway: 0.5, as: (u, v) => [u, Math.abs(v * 2 - 1)] }) }
    if (!near && i % 2) stalk(s, [[o[0] + d[0] * 0.2, o[1] + d[1] * 0.2, o[2] + d[2] * 0.2], p], () => 0.018, [0.42, 0.45, 0.4], { round: 3, sway: 0.5 })
  }
}
