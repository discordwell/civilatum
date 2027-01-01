import { dice, mix3, mul, unit, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../land/noise'
import { ALP } from './stuff'
import type { Ground } from './places/rocks/plan'

// Everything stands on something (an art director, 2027-01-01: "objects whose connection with the world has to be taken on faith"). Three things see to it, each for all of a kind: a stone goes on under the turf (`rooted`), what somebody has set down stands on
// a bit of level earth or has pressed the snow down (`footing`), and where something is built nothing is sown (flora/stands.ts, places/brook/works.ts). `stands.check.ts` says what still hangs in the air.

/** What one sees of a stone is its head. Seen from its middle in the direction `d` its skin is at `p`; from its waist down it gets hardly narrower, and goes so much deeper than a ball would (1: twice as deep): so on a slope too it comes out of the ground and does not lie on it, and its upper side,
 * on which one rolls, stays as it is. */
export function rooted(d: V3, p: V3, more: number): V3 {
  const t = Math.min(1, -d[1])
  if (t <= 0 || !more) return p
  const wide = Math.sqrt(1 + t * t)
  return [p[0] * wide, p[1] * (1 + more * rise(0, 0.75, t)), p[2] * wide]
}

/** Earth as it is under turf, as it is on a path, and what snow is where it is pressed. */
const EARTH: RGB = [0.56, 0.44, 0.31], DUST: RGB = [0.74, 0.6, 0.43], PRESSED: RGB = [0.6, 0.68, 0.76]
/**
 * The bit of ground under something that stands, its foot `r` wide and at the height `y`: level there, with a low rim pressed up round it, and out from that down to the ground that is there, the farther the more that falls away. In snow it is a dent with a rim of snow.
 */
export function footing(s: Sink, ground: Ground, [x, y, z]: V3, r: number, seed: number, { snow = false, lip = snow ? 0.16 : 0.09 }: { snow?: boolean; /** How high its rim is, for how wide the foot is. */ lip?: number } = {}): void {
  const many = 26, rows = [0, 0.7, 1, 1.12, 1.26, 1.45, 1.75, 2.15] as const, high = r * lip
  const at = (i: number, j: number): V3 => {
    const a = (i / many) * Math.PI * 2, k = rows[j]!, c = Math.cos(a), n = Math.sin(a)
    // Downhill it runs out farther, and nowhere in a circle.
    const falls = Math.max(0, y - ground(x + c * r * 1.6, z + n * r * 1.6)), far = r * (k <= 1.12 ? k : 1.12 + (k - 1.12) * (1 + 0.9 * (falls / r) + 0.45 * hills(c * 1.3 + seed, n * 1.3, 51))), px = x + c * far, pz = z + n * far
    const own = ground(px, pz), out = rise(1.12, 2.15, k), rim = high * rise(0.96, 1.12, k) * (1 - rise(1.2, 1.9, k)) * (0.75 + 0.5 * dice(i % many + seed))
    return [px, k <= 1 ? y - 0.02 : Math.max(mix(y - 0.02, own, out) + rim, own + rim * 0.6) - 0.09 * rise(1.7, 2.15, k), pz]
  }
  const p = rows.map((_, j) => Array.from({ length: many }, (_, i) => at(i, j))), get = (i: number, j: number): V3 => p[Math.min(rows.length - 1, Math.max(0, j))]![((i % many) + many) % many]!
  const corner = (i: number, j: number): void => {
    const [a, b, c, d] = [get(i + 1, j), get(i - 1, j), get(i, j + 1), get(i, j - 1)], u: V3 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v: V3 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]
    const n0: V3 = j ? [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] : [0, 1, 0], n = unit(n0[1] < 0 ? mul(n0, -1) : n0), o = get(i, j)
    const c0 = snow ? mix3(PRESSED, [0.8, 0.82, 0.84], rise(1, 1.5, rows[j]!)) : mul(EARTH, 0.86 + 0.2 * dice(i * 3 + j * 7 + seed))
    s.corner(o[0], o[1], o[2], n[0], n[1], n[2], c0 as RGB, snow ? ALP.snow : ALP.soil)
  }
  s.room(many * rows.length * 6)
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < many; i++) { corner(i, j); corner(i + 1, j + 1); corner(i, j + 1); if (j) { corner(i, j); corner(i + 1, j); corner(i + 1, j + 1) } }
}
/** Where one comes up onto boards feet have trodden the earth against their edge: from the middle of that, `o`, out along `way` and down to the ground, as far as it likes; `half` as wide as they are, and `top` is how high it stands there. */
export function trodden(s: Sink, ground: Ground, o: V3, [wx, , wz]: V3, half: number, top: number, seed: number): void {
  const nu = 34, nv = 7, at = (i: number, j: number): V3 => {
    // It ends in tongues and crumbs, and nowhere in a line.
    const k = (i / nu) * 2 - 1, v = j / nv, far = v * (1.15 + 0.55 * hills((k + 1) * 2.5 + seed, 3, 44) + 0.3 * hills((k + 1) * 9 + seed, 5, 46) + 0.22 * (dice(i * 3 + seed) - 0.5)) - 0.25, aside = k * (half + 0.75), x = o[0] + wx * far - wz * aside, z = o[2] + wz * far + wx * aside, g = ground(x, z)
    return [x, mix(Math.max(g, top), g - 0.03, Math.max(rise(0.72, 1, Math.abs(k)), v ** 0.55)) + 0.05 * hills(k * 7.5 + seed, v * 5, 45) * rise(0, 0.2, v) * (1.15 - v), z]
  }
  const p = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, i) => at(i, j)))
  s.room(nu * nv * 6)
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [a, b] of [[i, j], [i + 1, j + 1], [i, j + 1], [i, j], [i + 1, j], [i + 1, j + 1]] as const) {
    const [l, r, n, f] = [p[b]![Math.max(0, a - 1)]!, p[b]![Math.min(nu, a + 1)]!, p[Math.max(0, b - 1)]![a]!, p[Math.min(nv, b + 1)]![a]!], q = p[b]![a]!
    const up = unit([(f[1] - n[1]) * (r[2] - l[2]) - (f[2] - n[2]) * (r[1] - l[1]), (f[2] - n[2]) * (r[0] - l[0]) - (f[0] - n[0]) * (r[2] - l[2]), (f[0] - n[0]) * (r[1] - l[1]) - (f[1] - n[1]) * (r[0] - l[0])]), m = up[1] < 0 ? mul(up, -1) : up
    s.corner(q[0], q[1], q[2], m[0], m[1], m[2], mul(DUST, 0.92 + 0.13 * dice(a * 7 + b * 31 + seed)) as RGB, ALP.soil)
  }
}
