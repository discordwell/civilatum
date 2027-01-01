import { dice, lerp, mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { barky, limb, net } from './forms'
import { BRACKEN, GAP_AT, wallAt } from './wall'

// What looks through where the wall has fallen: the first trees of the forest that goes on up the mountain behind it. Trunks like towers, dead branches on them as far up as it is dark, and from there on one roof of needles over the other.

const NEEDLES: RGB = [0.1, 0.17, 0.08], TIPS: RGB = [0.22, 0.32, 0.12]
/** A branch with its needles is a roof: a ridge that sags and lifts its tip again, and to both sides of it what hangs down from it, ragged. */
function bough(s: Sink, at: V3, turn: number, long: number, seed: number, fine: boolean): void {
  const [c, n] = [Math.cos(turn), Math.sin(turn)], steps = fine ? 9 : 3
  net(s, fine ? 6 : 2, steps, (u, v) => {
    const k = u * 2 - 1, out = long * v, wide = long * 0.27 * Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.84)) ** 0.7 * (fine ? 0.72 + 0.5 * dice(seed + Math.round(v * steps) * 3 + Math.sign(k)) : 1), y = long * (-0.42 * v + 0.2 * v ** 3)
    return [at[0] + c * out - n * k * wide, at[1] + y - Math.abs(k) ** 1.4 * wide * (0.75 + 0.35 * dice(seed + Math.round(v * steps))), at[2] + n * out + c * k * wide]
  }, { stuff: ALP.moss, turn: true, colour: (u, v) => mix3(NEEDLES, TIPS, Math.min(1, 0.15 + 0.5 * v + 0.45 * Math.abs(u * 2 - 1) ** 2)) })
}
function spruce(s: Sink, seed: number, r: number, high: number, fine: boolean): void {
  const trunk = Array.from({ length: 7 }, (_, i): V3 => [0.8 * hills(i * 0.7, seed, 131), i ? high * (i / 6) : -3, 0.8 * hills(i * 0.7, seed + 5, 131)])
  limb(s, trunk, (v) => r * (1 - 0.93 * v) * (1 + 0.55 * Math.exp(-((v * high) / 5))), { seed, segs: fine ? 22 : 9, rings: fine ? 40 : 8, lump: 0.06, colour: barky(seed) })
  if (fine) for (let i = 0; i < 26; i++) { const y = high * (0.07 + 0.27 * (i / 26)), a = i * 2.4 + seed, l = r * (1.4 + 2.2 * dice(seed + i)), k = r * (1 - y / high); limb(s, [[Math.cos(a) * k * 0.9, y, Math.sin(a) * k * 0.9], [Math.cos(a) * (k + l * 0.6), y - 0.12 * l, Math.sin(a) * (k + l * 0.6)], [Math.cos(a + 0.2) * (k + l), y - 0.05 * l, Math.sin(a + 0.2) * (k + l)]], (v) => 0.24 * (1 - 0.8 * v), { seed: seed + i, segs: 5, rings: 5, colour: [0.32, 0.29, 0.25] }) }
  const rows = fine ? 24 : 9
  for (let i = 0; i < rows; i++) {
    const v = i / (rows - 1), y = high * lerp(0.31, 0.985, v), long = r * 7.4 * (1 - 0.93 * v) ** 0.85, many = fine ? 7 : 5
    for (let k = 0; k < many; k++) { const n = seed + i * 11 + k * 3; bough(s, [0, y + high * 0.012 * (dice(n) - 0.5), 0], (k / many) * 6.283 + i * 1.7 + 0.35 * (dice(n + 1) - 0.5), long * (0.82 + 0.34 * dice(n + 2)), n, fine) }
  }
}
const SPRUCES: readonly Prop[] = [[3.6, 138], [4.4, 164], [2.9, 112]].map(([r, h], i) => ({
  id: `alp.spruce.${i}`, floor: 'wood', seen: 900, plain: 95, draw: (s) => spruce(s, 7 + i * 13, r!, h!, true), far: (s) => spruce(s, 7 + i * 13, r!, h!, false),
  solid: (s) => limb(s, [[0, -3, 0], [0, 20, 0], [0, 44, 0]], (v) => r! * (1.2 - 0.4 * v), { seed: i, segs: 10, rings: 4, colour: [1, 1, 1] }),
}))
/** Where they stand: along the wall from the gap, and so far behind it. */
const STAND: readonly (readonly [along: number, behind: number, nth: number])[] = [[-21, 15, 1], [-9, 26, 0], [7.5, 19, 2], [16, 31, 1], [27, 14, 0], [-34, 27, 0], [40, 26, 1], [0, 42, 1], [-18, 46, 2], [54, 15, 2], [66, 30, 0], [-50, 16, 1]]
export function* forest(site: Site): Generator<void, void, void> {
  for (const [i, [along, behind, nth]] of STAND.entries()) {
    const { x, z, yaw } = wallAt(GAP_AT + along), px = x - Math.sin(yaw) * behind, pz = z - Math.cos(yaw) * behind
    if (Math.abs(pz) > 380) continue
    site.put(SPRUCES[nth]!, px, pz, { yaw: i * 1.9, size: 0.92 + 0.16 * dice(i) })
  }
  yield
  for (let i = 0; i < 16; i++) {
    const { x, z, yaw } = wallAt(GAP_AT + 34 * (dice(i * 3 + 1) - 0.5)), out = i % 4 ? -5 - 16 * dice(i * 5) : 6 + 5 * dice(i * 5), px = x + Math.sin(yaw) * out, pz = z + Math.cos(yaw) * out
    if (site.road(px, pz) > 2.6) site.put(BRACKEN, px, pz, { yaw: i, size: 0.65 + 0.5 * dice(i + 9), y: -0.2 })
  }
}
