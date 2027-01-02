import { add, dice, mul, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { clamp, hills, mix, rise } from '../land/noise'
import { ALP } from './stuff'

/** How it lies: half its length along the joint it grows out of (x of its frame) and half its breadth across, how thick it is, and by how much it bends with that joint, in metres at its ends. */
export interface Cushion { along: number; across: number; high: number; seed: number; c: RGB; bend?: number }
/** From so far in, in metres, it is single shoots and no cushion any more. */
const FRAYS = 0.1

/**
 * Moss, as it comes out of a wet joint (the y of its frame is out of what it lies on): one skin of cushions as large as a fist, thick along its middle and flat where it ends, and out of its rim come single shoots. It goes on a little under what it lies on, so nowhere is there a cut foot. No two are alike: outline, cushions and bend are
 * dice of its own. (Four domes side by side had been the same cauliflower on every beam, cut off in a straight line: two art directors, 2027-01-01.)
 */
export function cushion(s: Sink, f: Frame, { along, across, high, seed, c, bend = 0 }: Cushion): void {
  const d = (k: number): number => dice(seed * 5.3 + k), size = Math.sqrt(along * across), M = Math.round(clamp(10 + 24 * size, 12, 46)), K = size < 0.45 ? [0.4, 0.75, 1] : [0.26, 0.5, 0.72, 0.88, 1], [p1, p2, p3] = [d(1) * 6.28, d(2) * 6.28, d(3) * 40]
  const at = (a: number, k: number): V3 => {
    const q = k * (0.8 + 0.15 * Math.sin(a * 2 + p1) + 0.1 * Math.sin(a * 3 + p2) + 0.07 * Math.sin(a * 5 + p1 * 2) + 0.05 * Math.sin(a * 11 + p2 * 3) + (M > 26 ? 0.035 * Math.sin(a * 17 + p1 * 3) : 0)), x = Math.cos(a) * q * along, z = Math.sin(a) * q * across
    // Lower where two cushions meet, and lowest at the rim.
    const lump = 0.66 + 0.42 * hills(x / 0.36 + p3, z / 0.32, 12) + 0.2 * hills(x / 0.17 + p3, z / 0.17 + 5, 13)
    // (It runs out thin: with an edge as thick as a finger it had been a slab.)
    return [x, high * ((1 - rise(0.4, 1.03, k)) * lump - 0.1 * k ** 8), z + bend * (x / along) ** 2]
  }
  const out = (p: V3): V3 => [f.o[0] + f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2], f.o[1] + f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2], f.o[2] + f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2]]
  const turn = (n: V3): V3 => [f.x[0] * n[0] + f.y[0] * n[1] + f.z[0] * n[2], f.x[1] * n[0] + f.y[1] * n[1] + f.z[1] * n[2], f.x[2] * n[0] + f.y[2] * n[1] + f.z[2] * n[2]]
  const corner = (a: number, k: number): { p: V3; n: V3; c: RGB } => {
    const p = at(a, k), e = 0.06, [u, v, w, q] = [at(a + e / Math.max(k, 0.2), k), at(a - e / Math.max(k, 0.2), k), at(a, Math.min(1, k + e)), at(a, k - e)], [x1, y1, z1] = [u[0] - v[0], u[1] - v[1], u[2] - v[2]], [x2, y2, z2] = [w[0] - q[0], w[1] - q[1], w[2] - q[2]]
    const n: V3 = k < 0.01 ? [0, 1, 0] : [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2], l = (Math.hypot(...n) || 1) * Math.sign(n[1] || 1)
    // Young and light on top, brown and dark down at its foot.
    return { p: out(p), n: turn([n[0] / l, n[1] / l, n[2] / l]), c: mul(c, mix(0.66, 1.22, clamp(p[1] / high))) as RGB }
  }
  const rings = K.map((k) => Array.from({ length: M }, (_, i) => corner((-i / M) * Math.PI * 2, k))), first = rings[0]!
  // (Its middle is as high as what lies round it: by its own dice it had been the top of a tent.)
  const mid = { ...corner(0, 0), p: mul(first.reduce((sum, q) => add(sum, q.p), [0, 0, 0] as V3), 1 / M) }
  s.room(M * (K.length * 2 - 1) * 3)
  const put = (q: typeof mid): void => s.corner(...q.p, ...q.n, q.c, ALP.moss)
  for (let i = 0; i < M; i++) {
    const j = (i + 1) % M
    for (const q of [mid, rings[0]![i]!, rings[0]![j]!]) put(q)
    for (let k = 1; k < K.length; k++) for (const q of [rings[k - 1]![i]!, rings[k]![i]!, rings[k]![j]!, rings[k - 1]![i]!, rings[k]![j]!, rings[k - 1]![j]!]) put(q)
  }
  // The shoots: most of them round its rim, lying out over what it grows on, and a few that stand up out of it.
  const many = Math.round(clamp(17 * size, 5, 22)), light = mul(c, 1.02) as RGB
  s.room(many * 6)
  for (let i = 0; i < many; i++) {
    const stands = i % 4 === 3, a = ((i + 0.8 * d(i + 60)) / many) * Math.PI * 2, o = at(a, stands ? 0.25 + 0.55 * d(i + 70) : 0.93), l = FRAYS * (0.7 + 0.8 * d(i + 80)), w = 0.01 + 0.008 * d(i + 90), b = a + (d(i + 65) - 0.5) * 0.9, rises = stands ? 1 : 0.25 + 0.4 * d(i + 75)
    const way: V3 = [Math.cos(b) * l, rises * l * 0.8, Math.sin(b) * l], x: V3 = [-Math.sin(b) * w, 0, Math.cos(b) * w], root = add(o, [0, -0.015, 0]), belly = add(add(root, way, 0.5), [0, 0.012, 0]), n = turn([0, 1, 0])
    for (const q of [root, add(belly, x), add(root, way), root, add(root, way), add(belly, x, -1)]) s.corner(...out(q), ...n, light, ALP.moss)
  }
}
