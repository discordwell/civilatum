import { dice, lerp, mix3, mul, turned, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import type { Trunk } from '../wood/plan'
import { CROWN, LAYERED, within } from '../wood/sprigs'
import { barky, limb, net } from './forms'
import { BRACKEN, GAP_AT, wallAt } from './wall'
import { strip } from './wild'

// What looks through where the wall has fallen: the first trees of the forest that goes on up the mountain behind it. Trunks like towers, dead branches on them as far up as it is dark, and from there on one roof of needles over the other.

const NEEDLES: RGB = [0.1, 0.17, 0.08], TIPS: RGB = [0.22, 0.32, 0.12]
/** A branch: a spine that sags and lifts its tip again, and from it to both sides twigs full of needles that hang as from a washing line, ragged, with the light between them. */
function bough(s: Sink, at: V3, turn: number, long: number, seed: number): void {
  const [c, n] = [Math.cos(turn), Math.sin(turn)], many = 11
  const spine = (v: number): V3 => [at[0] + c * long * v, at[1] + long * (-0.4 * v + 0.22 * v ** 3), at[2] + n * long * v]
  strip(s, [0, 0.35, 0.7, 1].map(spine), (v) => 0.32 * (1 - 0.8 * v), () => [0.3, 0.24, 0.18], ALP.bark, [-n, 0, c])
  for (let i = 0; i < many; i++) for (const side of [-1, 1]) {
    const k = seed + i * 5 + side, v = (i + 0.35 + 0.5 * dice(k)) / many, o = spine(v), l = long * 0.3 * Math.sin(Math.PI * Math.min(1, 0.2 + v * 0.8)) ** 0.7 * (0.65 + 0.6 * dice(k + 1)), d: V3 = [-n * side * 0.86 + c * 0.42, 0, c * side * 0.86 + n * 0.42], hangs = 0.5 + 0.45 * dice(k + 2)
    strip(s, [0, 0.4, 0.75, 1].map((u): V3 => [o[0] + d[0] * l * u, o[1] - l * hangs * u ** 1.5, o[2] + d[2] * l * u]), (u) => 0.058 * long * (1 - 0.75 * u), (u) => mix3(NEEDLES, TIPS, 0.1 + 0.5 * v + 0.35 * u), ALP.moss, [c, 0.35 * side, n])
  }
}
/** The line of a trunk, and how thick it is on its way up. */
const line = (seed: number, high: number): V3[] => Array.from({ length: 7 }, (_, i): V3 => [0.8 * hills(i * 0.7, seed, 131), i ? high * (i / 6) : -3, 0.8 * hills(i * 0.7, seed + 5, 131)])
const girth = (r: number, high: number) => (v: number): number => r * (1 - 0.93 * v) * (1 + 0.55 * Math.exp(-((v * high) / 5)))
/** One of them from near by. From afar it is a tree of the wood: a trunk here, and its crown by the painter of the wood (FOREST). */
function spruce(s: Sink, seed: number, r: number, high: number): void {
  limb(s, line(seed, high), girth(r, high), { seed, segs: 22, rings: 40, lump: 0.06, colour: barky(seed) })
  for (let i = 0; i < 26; i++) { const y = high * (0.07 + 0.27 * (i / 26)), a = i * 2.4 + seed, l = r * (1.4 + 2.2 * dice(seed + i)), k = r * (1 - y / high); limb(s, [[Math.cos(a) * k * 0.9, y, Math.sin(a) * k * 0.9], [Math.cos(a) * (k + l * 0.6), y - 0.12 * l, Math.sin(a) * (k + l * 0.6)], [Math.cos(a + 0.2) * (k + l), y - 0.05 * l, Math.sin(a + 0.2) * (k + l)]], (v) => 0.24 * (1 - 0.8 * v), { seed: seed + i, segs: 5, rings: 5, colour: [0.32, 0.29, 0.25] }) }
  const rows = 24
  for (let i = 0; i < rows; i++) {
    const v = i / (rows - 1), y = high * lerp(0.31, 0.985, v), long = r * 7.4 * (1 - 0.93 * v) ** 0.85, many = 7
    for (let k = 0; k < many; k++) { const n = seed + i * 11 + k * 3; bough(s, [0, y + high * 0.012 * (dice(n) - 0.5), 0], (k / many) * 6.283 + i * 1.7 + 0.35 * (dice(n + 1) - 0.5), long * (0.82 + 0.34 * dice(n + 2)), n) }
  }
}
/** How thick the three of them are, and how high. */
const KINDS = [[3.6, 138], [4.4, 164], [2.9, 112]] as const
/** Up to so many metres from its middle one sees its needles. */
const NEEDLED = 95
const SPRUCES: readonly Prop[] = KINDS.map(([r, high], i) => ({
  id: `alp.spruce.${i}`, floor: 'wood', seen: 900, plain: NEEDLED, draw: (s) => spruce(s, 7 + i * 13, r, high),
  // Its trunk, a shade darker than near by, for its cracks are gone; and what throws its shadow: inside of the crown the painter of the wood gives it.
  far: (s) => {
    const own = barky(7 + i * 13)
    limb(s, line(7 + i * 13, high), girth(r, high), { seed: 7 + i * 13, segs: 10, rings: 8, lump: 0.06, colour: (u, v, p) => mul(own(u, v, p), 0.72) as RGB })
    net(s, ...LAYERED, (u, v) => { const [x, y, z] = within(2 * u - 1, v); return [(x * r) / 6, (y * high) / CROWN, (z * r) / 6] }, { colour: [0.022, 0.036, 0.018], stuff: ALP.moss, round: true })
  },
  solid: (s) => limb(s, [[0, -3, 0], [0, 20, 0], [0, 44, 0]], (v) => r * (1.2 - 0.4 * v), { seed: i, segs: 10, rings: 4, colour: [1, 1, 1] }),
}))
/** Where they stand: along the wall from the gap, and so far behind it; how large; and how far some of them lean, in radians. */
const STAND = ([[-21, 15, 1, 0.96], [-9, 26, 0, 1.1, 0.1], [7.5, 19, 2, 1.08], [16, 31, 1, 1.12], [27, 14, 0, 0.84, -0.11], [-34, 27, 0, 1.02], [40, 26, 1, 0.93, 0.08], [0, 42, 1, 0.9], [-18, 46, 2, 1.2], [54, 15, 2, 0.95, -0.09], [66, 30, 0, 1.14], [-50, 16, 1, 0.82, 0.12]] as const).map(([along, behind, nth, size, leans = 0], i) => {
  const { x, z, yaw } = wallAt(GAP_AT + along)
  return { nth, x: x - Math.sin(yaw) * behind, z: z - Math.cos(yaw) * behind, yaw: i * 1.9, size, leans }
}).filter((t) => Math.abs(t.z) <= 380)
/** The same for the painter of the wood (alp/places/wood/sown.ts), which hangs their boughs on them for whoever is far away. */
export const FOREST: readonly (Trunk & { /** From so many metres on it gets them. */ near: number })[] = STAND.map(({ nth, x, z, yaw, size, leans }) => { const [r, high] = KINDS[nth], { y } = turned([0, 0, 0], yaw, 0, leans), to = 100 / y[1]; return { x, z, r: r * size, high: high * size, lean: [y[0] * to, y[2] * to], roots: 5, broad: (r * size) / 4.6, near: NEEDLED * size } })
export function* forest(site: Site): Generator<void, void, void> {
  for (const { nth, x, z, yaw, size, leans } of STAND) site.put(SPRUCES[nth]!, x, z, { yaw, size, tilt: [0, leans] })
  yield
  for (let i = 0; i < 16; i++) {
    const { x, z, yaw } = wallAt(GAP_AT + 34 * (dice(i * 3 + 1) - 0.5)), out = i % 4 ? -5 - 16 * dice(i * 5) : 6 + 5 * dice(i * 5), px = x + Math.sin(yaw) * out, pz = z + Math.cos(yaw) * out
    if (site.road(px, pz) > 2.6) site.put(BRACKEN, px, pz, { yaw: i, size: 0.65 + 0.5 * dice(i + 9), y: -0.2 })
  }
}
