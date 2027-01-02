import { add, dice, mix3, mul, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { STUFF, type Actor, type Site } from '../../../types'
import { ALP } from '../../stuff'
import { layCat } from '../../folk'
import { cord, flowing, lid, skin } from './form'
import { piece, thing } from './lay'

// Where they sit in the evening: a bench before the wall, half a trunk on four legs, with a board behind it that has come loose at one end. The cat has it now. Beside it the boots, put out to dry, and a board over them.

const GREY: RGB = [0.47, 0.42, 0.36], RINGS: RGB = [0.54, 0.44, 0.3], LEATHER: RGB = [0.17, 0.105, 0.065]
export const BENCH = { x0: -39, x1: -12.5, z0: 50, z1: 55.8, seat: 29.5 } as const
/** Where the cat lies on it. */
export const CAT = { x: -27, z: 53.9 } as const

/** Half a trunk, its flat side up, polished by trousers. */
function seat(s: Sink): void {
  const long = BENCH.x1 - BENCH.x0, half = (BENCH.z1 - BENCH.z0) / 2
  const at = (u: number, v: number): V3 => {
    const x = u * long - long / 2, top = v <= 0.42, w = half * (1 + 0.05 * hills(x * 0.2, 1, 51)), wave = 0.05 * hills(x * 0.3, v * 5, 52)
    if (top) { const k = v / 0.42 * 2 - 1; return [x, wave * 0.6 - 0.05 * (1 - k * k) - 0.06 * Math.abs(k) ** 6, -k * w * 0.985] }
    const k = ((v - 0.42) / 0.58) * Math.PI
    return [x, -0.16 - Math.sin(k) * 1.15 * (1 + 0.1 * hills(x * 0.4, v * 6, 53)), -Math.cos(k) * w]
  }
  const paint = (_u: number, v: number, p: V3): RGB => mul(mix3(GREY, [0.5, 0.36, 0.2], v < 0.42 ? 0.55 * rise(0.6, 0.1, Math.abs(p[2] - 0.6) / half) * (0.7 + 0.3 * hills(p[0] * 0.18, 0, 54)) : 0), 1 + 0.08 * hills(p[0] * 0.5, v * 15, 55))
  skin(s, 26, 20, at, { c: paint, stuff: ALP.beam })
  for (const u of [0, 1]) lid(s, Array.from({ length: 20 }, (_, i) => at(u, i / 20)), [u ? 1 : -1, 0, 0], RINGS, ALP.cut)
}
/** One boot, standing on (0, 0) and going along x: a sole with nails in it, a cap of iron, laces that are open. */
function boot(s: Sink, n: number): void {
  // Along its foot and up its leg: middle, half as wide, half as high there, and which way the ring looks.
  const rings = ([[2.9, 0.72, 0, 0.42, 0.34, 0], [2.6, 0.86, 0, 0.82, 0.62, 0], [1.9, 0.98, 0, 1.02, 0.78, 0.05], [1, 1.12, 0, 1, 0.9, 0.12], [0.2, 1.42, 0, 0.9, 1.1, 0.35], [-0.4, 1.9, 0, 0.88, 1.2, 0.75], [-0.66, 2.6, 0, 0.92, 1.16, 1.2], [-0.72, 3.4, 0, 1.02, 1.2, 1.5], [-0.66, 4.3, 0, 1.12, 1.28, 1.57], [-0.6, 5, 0, 1.16, 1.34, 1.6]] as const)
  const ring = (i: number, u: number, k: number): V3 => {
    const [x, y, z, w, h, a] = rings[i]!, t = u * 2 * Math.PI, up = Math.sin(t) * h * k, side = Math.cos(t) * w * k, fold = 0.05 * hills(u < 1 ? u * 7 : 0, i * 1.7, n) * (i > 3 ? 1.6 : 0.5)
    return [x - Math.sin(a) * up + fold, Math.max(0.3, y + Math.cos(a) * up + fold), z + side]
  }
  const tone = (_u: number, v: number, p: V3): RGB => mul(LEATHER, 1 + 0.35 * hills(p[0] * 1.3, p[1] * 1.3 + p[2], n) + 0.5 * rise(0.25, 0, v) - 0.2 * rise(1.2, 0.3, p[1]))
  skin(s, 20, rings.length - 1, (u, v) => ring(Math.round(v * (rings.length - 1)), u, 1), { c: tone, stuff: ALP.hide })
  skin(s, 20, 3, (u, v) => ring(rings.length - 1 - Math.round(v * 3), u, v ? 0.86 : 1), { c: [0.09, 0.06, 0.045], stuff: ALP.hide, flip: true })
  lid(s, Array.from({ length: 12 }, (_, i) => ring(0, i / 12, 1)), [1, 0, 0], LEATHER, ALP.hide)
  // The sole.
  const edge = (u: number, k: number): V3 => { const t = u * 2 * Math.PI, c = Math.cos(t), z = Math.sin(t), x = c > 0 ? c * 2.45 : c * 1.55; return [x + 0.72 + (k - 1) * c * 0.1, 0, z * (0.98 - 0.16 * Math.exp(-((x + 0.1) ** 2)) - (c < -0.6 ? 0.08 : 0)) * k] }
  skin(s, 26, 3, (u, v) => { const p = edge(u, v === 1 ? 0.94 : 1.06); return [p[0], v < 0.3 ? 0 : v < 0.9 ? 0.4 : 0.46, p[2]] }, { c: [0.13, 0.095, 0.07], stuff: ALP.hide, flip: true })
  // Laces: over and across, and an end that hangs down.
  for (let i = 0; i < 4; i++) { const y = 1.95 + i * 0.62, x = [0.86, 0.6, 0.46, 0.42][i]!; cord(s, flowing([[x - 0.35, y, -0.85], [x + 0.02, y + 0.12, 0], [x - 0.35, y + 0.28, 0.85]], 4), 0.07, [0.45, 0.36, 0.22], ALP.rope, 5) }
  cord(s, flowing([[0.42, 3.95, 0.7], [0.8, 3.2, 1.15], [0.75, 1.8, 1.3], [1, 0.75, 1.5], [1.6, 0.12, 1.9]], 5), 0.065, [0.45, 0.36, 0.22], ALP.rope, 5)
}

/** Where the washing was carried out in: wicker, and what did not fit on the line is still in it. Whoever goes off the end of the board above the bench comes down there. */
export const BASKET = { x: -7.2, z: 52.7, r: 4.1, high: 4.6 } as const
function basket(s: Sink): void {
  const { r, high } = BASKET, N = 28, out = (y: number): number => r * (0.8 + 0.2 * (y / high) ** 0.7), withy: RGB = [0.56, 0.41, 0.22]
  for (let i = 0; i < N; i++) { const a = (i / N) * 2 * Math.PI; cord(s, [0, 0.2, 0.4, 0.6, 0.8, 1].map((v): V3 => [Math.cos(a) * out(v * high), v * high, Math.sin(a) * out(v * high)]), 0.11, mul(withy, 0.75), ALP.straw, 6) }
  // In and out between those that stand, each in one round line: with a corner at every one of those they had been cut with scissors.
  for (let k = 0; k < 17; k++) { const y = 0.2 + (k * (high - 0.3)) / 16; cord(s, Array.from({ length: 113 }, (_, i): V3 => { const a = (i / 112) * 2 * Math.PI, c = Math.cos((a * N) / 2 + k * Math.PI), w = out(y) + 0.14 * Math.sign(c) * Math.abs(c) ** 0.8; return [Math.cos(a) * w, y + 0.03 * Math.sin(a * 3 + k), Math.sin(a) * w] }), 0.145, mul(withy, 0.85 + 0.3 * dice(k)), ALP.straw, 6) }
  for (const k of [0, 1, 2]) cord(s, Array.from({ length: 121 }, (_, i): V3 => { const a = (i / 120) * 2 * Math.PI, t = a * 15 + (k * Math.PI * 2) / 3; return [Math.cos(a) * (r + 0.15 * Math.cos(t)), high + 0.1 + 0.13 * Math.sin(t), Math.sin(a) * (r + 0.15 * Math.cos(t))] }), 0.15, mul(withy, 1 + 0.08 * k), ALP.straw, 6)
  for (const k of [-1, 1]) cord(s, Array.from({ length: 29 }, (_, i): V3 => { const a = (i / 28) * Math.PI; return [k * (r + 0.1), high - 0.4 + Math.sin(a) * 1.5, Math.cos(a) * 1.3] }), 0.24, withy, ALP.straw, 9)
}
/** What is in it: heaped higher than its rim, and soft. */
const heap = (u: number, v: number): V3 => { const a = u * 2 * Math.PI, { r, high } = BASKET, k = v * (r - 0.25); return [Math.cos(a) * k, high - 0.5 + 1.5 * (1 - v * v) + (1 - v) * 0.35 * Math.sin(u * 13 + v * 5) + 0.32 * hills(Math.cos(a) * v * 3 + 5, Math.sin(a) * v * 3, 57) + 0.12 * Math.sin(Math.cos(a) * v * 11 + Math.sin(a) * v * 7), Math.sin(a) * k] }
/** Off the end of the board he may fall as he likes. */
const falls: Actor<{ on: true }> = {
  id: 'yard.basket', at: [BASKET.x, 28, BASKET.z], wakes: 60, seen: 0,
  begin: () => ({ on: true }),
  step(_me, s) {
    const r = s.ride
    if (r.kind === 'wheel' && r.air && r.at[1] > BENCH.seat - 3 && Math.hypot(r.at[0] - BASKET.x, r.at[2] - BASKET.z) < 9) r.soft = true
  },
  draw() {},
}

export function* bench(site: Site): Generator<void, void, void> {
  const { x0, x1, z0, z1, seat: y } = BENCH, mid = (x0 + x1) / 2
  thing(site, 'bench', [mid, y, (z0 + z1) / 2], 0, { draw: seat, solid: true, floor: 'wood', seen: 420 })
  for (const [i, x] of [x0 + 3.2, x0 + 4.6, x1 - 4.4, x1 - 3].entries()) for (const k of [-1, 1]) piece(site, [x + (i % 2 ? 0.5 : -0.5) + 0.3 * (dice(i + k) - 0.5), 21.8, (z0 + z1) / 2 + k * 2.5], [x, y - 0.8, (z0 + z1) / 2 + k * 1.5], { c: GREY, end: RINGS, stuff: ALP.beam, cut: ALP.cut, high: 0.5, wide: 0.48, thin: 0.85, n: 40 + i, square: 3 })
  yield
  // The board behind it: at the one end still nailed to the wall, at the other it has come down onto the seat. So it is a way up.
  piece(site, [x0 + 1.2, y - 0.56, 50.7], [x1 - 0.2, y + 5.4, 50.2], { c: mul(GREY, 1.05), end: RINGS, stuff: ALP.board, cut: ALP.cut, high: 0.62, wide: 0.78, n: 47, square: 9, bow: 0.08, floor: 'wood' })
  site.way({ id: 'back', points: [[x0 + 1.4, y + 0.1, 50.7], [mid, y + 3.05, 50.45], [x1 - 0.4, y + 6, 50.2]], pull: 1.6 })
  layCat(site, { at: [CAT.x, y, CAT.z], yaw: 0 })
  // From the grass up to it, over the boots.
  const a: V3 = [x0 - 19.6, 21.7, 54.4], b: V3 = [x0 + 0.5, y + 0.24, 51.3]
  piece(site, [a[0], a[1] - 0.05, a[2]], [b[0], b[1] - 0.05, b[2]], { c: [0.49, 0.42, 0.33], end: RINGS, stuff: ALP.board, cut: ALP.cut, high: 0.2, wide: 1.5, n: 48, square: 9, bow: 0.07, floor: 'wood' })
  site.way({ id: 'up', points: [[a[0] - 2, a[1] + 0.2, a[2] + 0.2], [a[0], a[1] + 0.2, a[2]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.2, (a[2] + b[2]) / 2], b, [b[0] + 1.6, y, 50.8]], pull: 2.6 })
  yield
  thing(site, 'boot.a', [-43.4, 21.9, 55.4], -1.15, { draw: (s) => boot(s, 3), solid: true, floor: 'cloth', seen: 260 })
  thing(site, 'boot.b', [-46.6, 22.95, 55.2], -0.85, { draw: (s) => boot(s, 4), solid: true, floor: 'cloth', seen: 260 }, [1.5, 0.02])
  thing(site, 'basket', [BASKET.x, 22.1, BASKET.z], 0.4, { draw: basket, seen: 300 })
  thing(site, 'basket.cloths', [BASKET.x, 22.1, BASKET.z], 0.4, { draw: (s) => skin(s, 40, 12, heap, { c: (_u, v, p) => mul([0.72, 0.68, 0.58], (0.86 + 0.14 * v) * (1 + 0.08 * hills(p[0] * 1.6, p[2] * 1.6, 58))), stuff: STUFF.cloth }), solid: (s) => skin(s, 14, 5, (u, v) => (v === 1 ? [Math.cos(u * 6.2832) * BASKET.r, BASKET.high - 0.3, Math.sin(u * 6.2832) * BASKET.r] : [heap(u, v)[0], BASKET.high - 0.5 + 1.5 * (1 - v * v), heap(u, v)[2]]), { c: GREY, stuff: 0 }), floor: 'cloth', seen: 300 })
  site.draw((s) => skin(s, 14, 1, (u, v) => [BASKET.x + Math.cos(u * 6.2832) * BASKET.r * (0.82 + 0.18 * v), 22 + BASKET.high * v, BASKET.z + Math.sin(u * 6.2832) * BASKET.r * (0.82 + 0.18 * v)], { c: GREY, stuff: 0, flip: true }), { solid: 'only', floor: 'wood' })
  site.actor(falls)
  // The broom leans at the wall: a stick, and birch twigs tied to it. Behind the cans, where nobody looks along the wall: beside the lantern one had looked at him through all its twigs, and it is too large to go from before him.
  const foot: V3 = [0, 0, 0], top: V3 = [1.2, 22.2, -4.3]
  thing(site, 'broom', [38.9, 22.4, 53.2], 0, { seen: 300, draw: (s) => {
    cord(s, flowing([mix3(foot, top, 0.12), mix3(foot, top, 0.5), top], 5), (u) => 0.36 - 0.06 * u, [0.48, 0.37, 0.24], ALP.beam, 9)
    for (let i = 0; i < 90; i++) {
      const g = i * 2.4, r = 0.55 * Math.sqrt(dice(i)), w = 1.1 + 1.5 * dice(i + 7), from = add(mix3(foot, top, 0.22), [Math.cos(g) * r * 0.7, 0, Math.sin(g) * r * 0.7])
      cord(s, flowing([from, add(mix3(foot, top, 0.1), [Math.cos(g) * r * 1.3, 0, Math.sin(g) * r * 1.1]), add(foot, [Math.cos(g) * r * w * 1.5 - 0.5, 0.05 + 0.5 * dice(i + 9), Math.sin(g) * r * w])], 3), (u) => 0.075 - 0.045 * u, mul([0.3, 0.2, 0.12], 0.8 + 0.6 * dice(i + 3)), ALP.bark, 4)
    }
    for (const u of [0.14, 0.19]) { const o = mix3(foot, top, u); cord(s, Array.from({ length: 13 }, (_, i) => { const g = (i / 12) * 2 * Math.PI; return add(o, [Math.cos(g) * 0.78, 0.08 * Math.sin(g * 2), Math.sin(g) * 0.72]) }), 0.12, [0.5, 0.42, 0.26], ALP.rope, 5) }
  } })
}
