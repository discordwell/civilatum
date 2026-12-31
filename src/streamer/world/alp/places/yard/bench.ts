import { add, clamp, dice, mix3, mul, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import type { Actor, Site } from '../../../types'
import { ALP } from '../../stuff'
import { cord, flowing, lid, skin } from './form'
import { piece, thing } from './lay'

// Where they sit in the evening: a bench before the wall, half a trunk on four legs, with a board behind it that has come loose at one end. The cat has it now. Beside it the boots, put out to dry, and a board over them.

const GREY: RGB = [0.47, 0.42, 0.36], RINGS: RGB = [0.54, 0.44, 0.3], LEATHER: RGB = [0.17, 0.105, 0.065]
export const BENCH = { x0: -39, x1: -12.5, z0: 50, z1: 55.8, seat: 29.5 } as const
/** Where the cat lies on it. */
export const CAT = { x: -29, z: 52.4 } as const

/** Half a trunk, its flat side up, polished by trousers. */
function seat(s: Sink): void {
  const long = BENCH.x1 - BENCH.x0, half = (BENCH.z1 - BENCH.z0) / 2
  const at = (u: number, v: number): V3 => {
    const x = u * long - long / 2, a = u * 2 * Math.PI, top = v <= 0.42, w = half * (1 + 0.05 * hills(x * 0.2, 1, 51)), wave = 0.05 * hills(x * 0.3, v * 5, 52)
    void a
    if (top) { const k = v / 0.42 * 2 - 1; return [x, wave * 0.6 - 0.05 * (1 - k * k) - 0.06 * Math.abs(k) ** 6, -k * w * 0.985] }
    const k = ((v - 0.42) / 0.58) * Math.PI
    return [x, -0.16 - Math.sin(k) * 1.15 * (1 + 0.1 * hills(x * 0.4, v * 6, 53)), -Math.cos(k) * w]
  }
  const paint = (u: number, v: number, p: V3): RGB => mul(mix3(GREY, [0.5, 0.36, 0.2], v < 0.42 ? 0.55 * rise(0.6, 0.1, Math.abs(p[2] - 0.6) / half) * (0.7 + 0.3 * hills(p[0] * 0.18, 0, 54)) : 0), 1 + 0.08 * hills(p[0] * 0.5, v * 15, 55) + 0 * u)
  skin(s, 26, 20, at, { c: paint, stuff: ALP.beam })
  for (const u of [0, 1]) lid(s, Array.from({ length: 20 }, (_, i) => at(u, i / 20)), [u ? 1 : -1, 0, 0], RINGS, ALP.cut)
}
/** One boot, standing on (0, 0) and going along x: a sole with nails in it, a cap of iron, laces that are open. */
function boot(s: Sink, n: number): void {
  // Along its foot and up its leg: middle, half as wide, half as high there, and which way the ring looks.
  const rings = ([[2.9, 0.72, 0, 0.42, 0.34, 0], [2.6, 0.86, 0, 0.82, 0.62, 0], [1.9, 0.98, 0, 1.02, 0.78, 0.05], [1, 1.12, 0, 1, 0.9, 0.12], [0.2, 1.42, 0, 0.9, 1.1, 0.35], [-0.4, 1.9, 0, 0.88, 1.2, 0.75], [-0.66, 2.6, 0, 0.92, 1.16, 1.2], [-0.72, 3.4, 0, 1.02, 1.2, 1.5], [-0.66, 4.3, 0, 1.12, 1.28, 1.57], [-0.6, 5, 0, 1.16, 1.34, 1.6]] as const)
  const ring = (i: number, u: number, k: number): V3 => {
    const [x, y, z, w, h, a] = rings[i]!, t = u * 2 * Math.PI, up = Math.sin(t) * h * k, side = Math.cos(t) * w * k, fold = 0.05 * hills(u < 1 ? u * 7 : 0, i * 1.7, n) * (i > 3 ? 1.6 : 0.5)
    return [x - Math.sin(a) * up * -1 * -1 + Math.cos(a) * 0 + fold, Math.max(0.3, y + Math.cos(a) * up + fold), z + side]
  }
  const tone = (_u: number, v: number, p: V3): RGB => mul(LEATHER, 1 + 0.35 * hills(p[0] * 1.3, p[1] * 1.3 + p[2], n) + 0.5 * rise(0.25, 0, v) - 0.2 * rise(1.2, 0.3, p[1]))
  skin(s, 20, rings.length - 1, (u, v) => ring(Math.round(v * (rings.length - 1)), u, 1), { c: tone, stuff: ALP.hide })
  skin(s, 20, 3, (u, v) => ring(rings.length - 1 - Math.round(v * 3), u, v ? 0.86 : 1), { c: [0.09, 0.06, 0.045], stuff: ALP.hide, flip: true })
  lid(s, Array.from({ length: 12 }, (_, i) => ring(0, i / 12, 1)), [1, 0, 0], LEATHER, ALP.hide)
  // The sole.
  const edge = (u: number, k: number): V3 => { const t = u * 2 * Math.PI, c = Math.cos(t), z = Math.sin(t), x = c > 0 ? c * 2.45 : c * 1.55; return [(x + 0.72) * 1 + (k - 1) * c * 0.1, 0, z * (0.98 - 0.16 * Math.exp(-((x + 0.1) ** 2)) - (c < -0.6 ? 0.08 : 0)) * k] }
  skin(s, 26, 3, (u, v) => { const p = edge(u, v === 1 ? 0.94 : 1.06); return [p[0], v < 0.3 ? 0 : v < 0.9 ? 0.4 : 0.46, p[2]] }, { c: [0.13, 0.095, 0.07], stuff: ALP.hide, flip: true })
  // Laces: over and across, and an end that hangs down.
  for (let i = 0; i < 4; i++) { const y = 1.95 + i * 0.62, x = [0.86, 0.6, 0.46, 0.42][i]!; cord(s, flowing([[x - 0.35, y, -0.85], [x + 0.02, y + 0.12, 0], [x - 0.35, y + 0.28, 0.85]], 4), 0.07, [0.45, 0.36, 0.22], ALP.rope, 5) }
  cord(s, flowing([[0.42, 3.95, 0.7], [0.8, 3.2, 1.15], [0.75, 1.8, 1.3], [1, 0.75, 1.5], [1.6, 0.12, 1.9]], 5), 0.065, [0.45, 0.36, 0.22], ALP.rope, 5)
}

/** Whoever comes along the bench in front of her: she takes her tail out of the way, without waking up. (Hers is a stand-in until alp/folk/cat.ts is there.) */
export interface CatMe { lift: number; v: number; said: number }
export const cat: Actor<CatMe> = {
  id: 'yard.cat', at: [CAT.x, BENCH.seat, CAT.z], wakes: 90, seen: 220,
  begin: () => ({ lift: 0, v: 0, said: -999 }),
  step(me, s) {
    const [x, y, z] = s.ride.at, comes = y > BENCH.seat - 0.5 && y < BENCH.seat + 3 && z < BENCH.z1 + 0.6 && x > CAT.x - 7 && x < CAT.x + 7
    me.v += ((comes ? 1 : 0) - me.lift) * 0.02 - me.v * 0.18
    me.lift = clamp(me.lift + me.v, 0, 1.1)
    if (comes && s.tick - me.said > 400) { me.said = s.tick; say(s, 'purr', 1, [CAT.x, BENCH.seat + 1.5, CAT.z], 0.4) }
  },
  draw(me, sink, s) {
    const t = s.tick / 60, breath = 1 + 0.018 * Math.sin(t * 1.5), o: V3 = [CAT.x, BENCH.seat, CAT.z - 0.4]
    const stripe = (p: V3, k: number): RGB => { const w = Math.sin((p[0] - o[0]) * 3.1 + 1.6 * Math.sin((p[2] - o[2]) * 0.9) + k), g = rise(0.1, 0.75, w) * rise(o[1] + 0.5, o[1] + 1.6, p[1]); return mix3([0.42, 0.4, 0.37], [0.13, 0.125, 0.12], g * 0.85) }
    const lump = (at: V3, r: V3, k = 0, c?: RGB, segs = 22): void => skin(sink, segs, Math.round(segs * 0.6), (u, v) => { const a = u * 2 * Math.PI, b = v * Math.PI; return [at[0] + Math.sin(b) * Math.cos(a) * r[0], at[1] + Math.cos(b) * r[1], at[2] + Math.sin(b) * Math.sin(a) * r[2]] }, { c: (_u, _v, p) => c ?? stripe(p, k), stuff: ALP.fur, flip: true })
    lump(add(o, [0.2, 1.42 * breath, 0]), [2.9, 1.72 * breath, 1.75])
    lump(add(o, [1.6, 1.3, 0.35]), [1.75, 1.45 * breath, 1.6], 1)
    // Her head on her paws.
    lump(add(o, [-2.5, 1.12, 0.95]), [1.18, 1.0, 1.08], 2)
    lump(add(o, [-3.3, 0.78, 1.5]), [0.46, 0.36, 0.44], 0, [0.66, 0.63, 0.58], 12)
    lump(add(o, [-3.62, 0.94, 1.72]), [0.13, 0.1, 0.13], 0, [0.4, 0.2, 0.19], 8)
    for (const k of [0, 1]) lump(add(o, [-2.7 + k * 0.7, 0.32, 1.95 + k * 0.12]), [0.72, 0.34, 0.36], 0, [0.68, 0.65, 0.6], 12)
    const hear = 0.14 * Math.max(0, Math.sin(t * 0.7)) ** 12
    for (const k of [0, 1]) skin(sink, 8, 3, (u, v) => { const a = u * 2 * Math.PI, w = (1 - v) * 0.42; return add(o, [-2.35 + k * 0.62 + Math.cos(a) * w * 0.9 - hear * k * v, 1.85 + v * 0.85, 0.75 - k * 0.75 + Math.sin(a) * w * 0.55 + v * 0.1]) }, { c: [0.3, 0.28, 0.26], stuff: ALP.fur, flip: true })
    // Eyes shut: a dark line each.
    for (const k of [0, 1]) cord(sink, [[-3.36 + k * 0.72, 1.36, 1.55 + k * 0.42], [-3.12 + k * 0.62, 1.29, 1.72 + k * 0.3], [-2.92 + k * 0.6, 1.36, 1.8 + k * 0.2]].map((p) => add(o, p as unknown as V3)), 0.045, [0.05, 0.045, 0.04], ALP.fur, 4)
    // The tail hangs over the edge, and its tip beats time.
    const beat = Math.sin(t * 2.1) * Math.max(0, Math.sin(t * 0.37)) * 0.55, up = me.lift, edge = BENCH.z1 - o[2] + 0.12
    const line = flowing([[2.9, 0.75, 0.3], [3.5, 0.5 + up * 1.4, 1.5], [3.6, 0.38 + up * 4.6, edge - 0.9 - up * 0.3], [3.6 + beat * 0.1, -0.5 + up * 7.2, edge + 0.2 - up * 0.6], [3.55 + beat * 0.5, -2.1 + up * 9.4, edge + 0.32 + up * 0.2], [3.4 + beat * 1.3, -3.4 + up * 10.6, edge + 0.4 + up * 1.2]].map((p) => add(o, p as unknown as V3)), 4)
    skin(sink, 10, line.length - 1, (u, v) => { const i = Math.round(v * (line.length - 1)), p = line[i]!, q = line[Math.min(i + 1, line.length - 1)]!, d: V3 = [0, q[1] - p[1], q[2] - p[2]], l = Math.hypot(d[1], d[2]) || 1, a = u * 2 * Math.PI, r = 0.34 * (1 - 0.35 * v) * (v > 0.97 ? 0.3 : 1); return [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r * (d[2] / l), p[2] - Math.sin(a) * r * (d[1] / l)] }, { c: (_u, v) => (Math.sin(v * 34) > 0.1 || v > 0.88 ? [0.15, 0.14, 0.135] : [0.42, 0.4, 0.37]), stuff: ALP.fur, flip: true })
  },
  body: () => [{ shape: 'box', f: { o: [CAT.x + 0.1, BENCH.seat + 1.3, CAT.z - 0.7], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, half: [3.3, 1.3, 1.5], floor: 'cloth' }],
}

export function* bench(site: Site): Generator<void, void, void> {
  const { x0, x1, z0, z1, seat: y } = BENCH, mid = (x0 + x1) / 2
  thing(site, 'bench', [mid, y, (z0 + z1) / 2], 0, { draw: seat, solid: true, floor: 'wood', seen: 420 })
  for (const [i, x] of [x0 + 3.2, x0 + 4.6, x1 - 4.4, x1 - 3].entries()) for (const k of [-1, 1]) piece(site, [x + (i % 2 ? 0.5 : -0.5) + 0.3 * (dice(i + k) - 0.5), 21.8, (z0 + z1) / 2 + k * 2.5], [x, y - 0.8, (z0 + z1) / 2 + k * 1.5], { c: GREY, end: RINGS, stuff: ALP.beam, cut: ALP.cut, high: 0.5, wide: 0.48, thin: 0.85, n: 40 + i, square: 3 })
  yield
  // The board behind it: at the one end still nailed to the wall, at the other it has come down onto the seat. So it is a way up.
  piece(site, [x0 + 1.2, y + 0.32, 50.9], [x1 - 0.6, y + 5.4, 49.9], { c: mul(GREY, 1.05), end: RINGS, stuff: ALP.board, cut: ALP.cut, high: 0.62, wide: 0.42, n: 47, square: 9, bow: 0.08, floor: 'wood' })
  site.way({ id: 'back', points: [[x0 + 1.4, y + 0.95, 50.9], [mid, y + 3.4, 50.4], [x1 - 0.8, y + 6, 49.9]], pull: 2.4 })
  // From the grass up to it, over the boots.
  const a: V3 = [x0 - 20.4, 21.6, 55.2], b: V3 = [x0 + 0.5, y + 0.24, 53.2]
  piece(site, [a[0], a[1] - 0.05, a[2]], [b[0], b[1] - 0.05, b[2]], { c: [0.49, 0.42, 0.33], end: RINGS, stuff: ALP.board, cut: ALP.cut, high: 0.2, wide: 1.5, n: 48, square: 9, bow: 0.07, floor: 'wood' })
  site.way({ id: 'up', points: [[a[0] - 2, a[1] + 0.2, a[2] + 0.2], [a[0], a[1] + 0.2, a[2]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.2, (a[2] + b[2]) / 2], b, [b[0] + 5, y, 53.6]], pull: 3 })
  yield
  thing(site, 'boot.a', [-44.6, 21.9, 57.4], -1.15, { draw: (s) => boot(s, 3), solid: true, floor: 'cloth', seen: 260 })
  thing(site, 'boot.b', [-47.4, 22.95, 56.6], -0.85, { draw: (s) => boot(s, 4), solid: true, floor: 'cloth', seen: 260 }, [1.5, 0.02])
  // The broom leans at the wall: a stick, and birch twigs tied to it.
  const foot: V3 = [24.6, 22.4, 53.2], top: V3 = [25.8, 44.6, 48.9]
  site.draw((s) => {
    cord(s, flowing([mix3(foot, top, 0.12), mix3(foot, top, 0.5), top], 5), (u) => 0.36 - 0.06 * u, [0.48, 0.37, 0.24], ALP.beam, 9)
    for (let i = 0; i < 90; i++) {
      const g = i * 2.4, r = 0.55 * Math.sqrt(dice(i)), w = 1.1 + 1.5 * dice(i + 7), from = add(mix3(foot, top, 0.22), [Math.cos(g) * r * 0.7, 0, Math.sin(g) * r * 0.7])
      cord(s, flowing([from, add(mix3(foot, top, 0.1), [Math.cos(g) * r * 1.3, 0, Math.sin(g) * r * 1.1]), add(foot, [Math.cos(g) * r * w * 1.5 - 0.5, 0.05 + 0.5 * dice(i + 9), Math.sin(g) * r * w])], 3), (u) => 0.075 - 0.045 * u, mul([0.3, 0.2, 0.12], 0.8 + 0.6 * dice(i + 3)), ALP.bark, 4)
    }
    for (const u of [0.14, 0.19]) { const o = mix3(foot, top, u); cord(s, Array.from({ length: 13 }, (_, i) => { const g = (i / 12) * 2 * Math.PI; return add(o, [Math.cos(g) * 0.78, 0.08 * Math.sin(g * 2), Math.sin(g) * 0.72]) }), 0.12, [0.5, 0.42, 0.26], ALP.rope, 5) }
  }, { solid: false, floor: 'wood', seen: 300 })
}
