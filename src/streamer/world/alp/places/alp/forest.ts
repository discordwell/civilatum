import { dice, mul, turned, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import type { Trunk } from '../wood/plan'
import { CROWN, LAYERED, within } from '../wood/fir'
import { barky, limb, net } from './forms'
import { BRACKEN, GAP_AT, wallAt } from './wall'

// What looks through where the wall has fallen: the first trees of the forest that goes on up the mountain behind it. Trunks like towers, dead branches on them as far up as it is dark, and from there on one roof of needles over the other.

/** The line of a trunk, and how thick it is on its way up. */
const line = (seed: number, high: number): V3[] => Array.from({ length: 7 }, (_, i): V3 => [0.8 * hills(i * 0.7, seed, 131), i ? high * (i / 6) : -3, 0.8 * hills(i * 0.7, seed + 5, 131)])
const girth = (r: number, high: number) => (v: number): number => r * (1 - 0.93 * v) * (1 + 0.55 * Math.exp(-((v * high) / 5)))
/** What throws its shadow, and what one sees between two boughs of it: the dark in the middle of its crown, so much of it as its boughs leave. */
const core = (s: Sink, r: number, high: number): void => net(s, ...LAYERED, (u, v) => { const [x, y, z] = within(2 * u - 1, v); return [(x * r) / 22, (y * high) / CROWN, (z * r) / 22] }, { colour: [0.022, 0.036, 0.018], stuff: ALP.moss, round: true })
/** How thick the three of them are, and how high. */
const KINDS = [[3.6, 138], [4.4, 164], [2.9, 112]] as const
/** Each is a trunk here; what grows on it is hung there by the painter of the wood (alp/places/wood/sown.ts). */
const SPRUCES: readonly Prop[] = KINDS.map(([r, high], i) => ({
  id: `alp.spruce.${i}`, floor: 'wood', seen: 900, plain: 95,
  draw: (s) => {
    limb(s, line(7 + i * 13, high), girth(r, high), { seed: 7 + i * 13, segs: 22, rings: 40, lump: 0.06, colour: barky(7 + i * 13) })
    core(s, r, high)
  },
  // A shade darker than near by, for its cracks are gone.
  far: (s) => {
    const own = barky(7 + i * 13)
    limb(s, line(7 + i * 13, high), girth(r, high), { seed: 7 + i * 13, segs: 10, rings: 8, lump: 0.06, colour: (u, v, p) => mul(own(u, v, p), 0.72) as RGB })
    core(s, r, high)
  },
  solid: (s) => limb(s, [[0, -3, 0], [0, 20, 0], [0, 44, 0]], (v) => r * (1.2 - 0.4 * v), { seed: i, segs: 10, rings: 4, colour: [1, 1, 1] }),
}))
/** Where they stand: along the wall from the gap, and so far behind it; how large; and how far some of them lean, in radians. */
const STAND = ([[-21, 15, 1, 0.96], [-9, 26, 0, 1.1, 0.1], [7.5, 19, 2, 1.08], [16, 31, 1, 1.12], [27, 14, 0, 0.84, -0.11], [-34, 27, 0, 1.02], [40, 26, 1, 0.93, 0.08], [0, 42, 1, 0.9], [-18, 46, 2, 1.2], [54, 15, 2, 0.95, -0.09], [66, 30, 0, 1.14], [-50, 16, 1, 0.82, 0.12]] as const).map(([along, behind, nth, size, leans = 0], i) => {
  const { x, z, yaw } = wallAt(GAP_AT + along)
  return { nth, x: x - Math.sin(yaw) * behind, z: z - Math.cos(yaw) * behind, yaw: i * 1.9, size, leans }
}).filter((t) => Math.abs(t.z) <= 380)
/** The same for the painter of the wood, which hangs their boughs on them. */
export const FOREST: readonly Trunk[] = STAND.map(({ nth, x, z, yaw, size, leans }) => { const [r, high] = KINDS[nth], { y } = turned([0, 0, 0], yaw, 0, leans), to = 100 / y[1]; return { x, z, r: r * size, high: high * size, lean: [y[0] * to, y[2] * to], roots: 5, broad: (r * size) / 4.6 } })
export function* forest(site: Site): Generator<void, void, void> {
  for (const { nth, x, z, yaw, size, leans } of STAND) site.put(SPRUCES[nth]!, x, z, { yaw, size, tilt: [0, leans] })
  yield
  for (let i = 0; i < 16; i++) {
    const { x, z, yaw } = wallAt(GAP_AT + 34 * (dice(i * 3 + 1) - 0.5)), out = i % 4 ? -5 - 16 * dice(i * 5) : 6 + 5 * dice(i * 5), px = x + Math.sin(yaw) * out, pz = z + Math.cos(yaw) * out
    if (site.road(px, pz) > 2.6) site.put(BRACKEN, px, pz, { yaw: i, size: 0.65 + 0.5 * dice(i + 9), y: -0.2 })
  }
}
