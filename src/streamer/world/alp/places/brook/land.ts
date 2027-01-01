import { clamp, hills, mix, rise } from '../../../land/noise'
import type { Paint, Road } from '../../../types'
import { brook, type Brook } from '../../stream'
import { CHANNEL, offChannel } from './works'

// The ground of the brook where it is not the bed itself (alp/stream.ts): a hollow through which one sees up to the mill, room under the channel, and the paths.

/** From the round one looks up this hollow to the wheel. */
const SIGHT = { from: [197, -4], to: [207, -60], wide: 9, low: 36.6, steep: 0.155 } as const
/** So deep under the hollow of the channel the ground is at the least, and at its beginning where it lies in the turf. */
const ROOM = 1.5
function under(x: number, z: number): number {
  let best = Infinity, y = Infinity
  for (let i = 1; i < CHANNEL.length; i++) {
    const [a, b] = [CHANNEL[i - 1]!, CHANNEL[i]!], [dx, dz] = [b[0] - a[0], b[2] - a[2]], u = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z)
    if (d < best) [best, y] = [d, a[1] + (b[1] - a[1]) * u - ROOM + Math.max(0, d - 3.4) * 0.85]
  }
  return y
}
/** So high the land beside the brook has to be at the least, or there would be water with no ground to hold it: right at it as high as the water, a few metres off as the brook is on the whole. */
const shore = ({ d, wide, y, even }: Brook): number => mix(Math.max(y, even), even, rise(wide + 1.5, wide + 7, d)) + 0.5
export function land(x: number, z: number, y: number): number {
  // At its mouth the trunk lies in the shore: there the gravel stays under it as well.
  if (z < -70 && z > -229) { const most = under(x, z), b = brook(x, z); if (y > most && b.d > b.wide) y = z < -214 ? Math.min(y, mix(most + ROOM - 0.5, y, rise(1.9, 3.2, offChannel(x, z)))) : Math.max(most, b.y + 0.3) }
  if (z < SIGHT.from[1] + 4 && z > SIGHT.to[1] - 6 && x > 184 && x < 226) {
    const [ax, az] = SIGHT.from, [bx, bz] = SIGHT.to, u = clamp((z - az) / (bz - az)), off = Math.abs(x - ax - (bx - ax) * u), most = SIGHT.low + (az - z) * SIGHT.steep + hills(x / 7, z / 7, 14) * 0.3 + Math.max(0, off - SIGHT.wide * 0.55) ** 1.5 * 0.16
    // Up to the pool again, whose edge has to hold it.
    const b = brook(x, z), edge = b.d < b.wide + 12 ? shore(b) - Math.max(0, b.d - b.wide - 1) * 0.55 : -Infinity
    if (y > most) y = Math.max(most, Math.min(y, edge), y - 9 * rise(0, 14, az + 4 - z))
  }
  // And past it, over the gorge, to the fall itself.
  if (z < -16 && z > -128 && x > 172 && x < 212) {
    const off = Math.abs(x - (192.5 - ((-14 - z) * 9.5) / 240)), most = 40.6 + (-14 - z) * 0.146 + hills(x / 7, z / 7, 18) * 0.3 + Math.max(0, off - 5) ** 1.5 * 0.13, b = brook(x, z)
    if (y > most && b.d > b.wide) y = Math.max(most, shore(b) - Math.max(0, b.d - b.wide - 1) * 0.5, y - 6)
  }
  return y
}

const earth: Paint = { floor: 'dirt', tint: [0.62, 0.5, 0.38] }
/** The paths. One goes to the stepping stones and up to the pool; one from the round over the bridge and along the other bank up to those stones again; one over the lower bridge to where one sees it go. */
export const roads: readonly Road[] = [
  { id: 'brook.stones', wide: 5.5, steep: 14, paint: earth, points: [[140, -164], [148, 70.9, -168.6], [154, 69.7, -171.4], [160, 68.2, -172.8], [165.6, 66.95, -173.2], [167.4, 66.9, -173.2]] },
  { id: 'brook.pool', wide: 5, steep: 14, paint: earth, points: [[149, -169], [152, -182], [154, -196], [153.6, -209], [154.4, -219], [157.4, -226.4], [162.6, 75.9, -230.6]] },
  { id: 'brook.fallen', wide: 4.5, steep: 14, paint: earth, points: [[154, -171.4], [160, -166.4], [165.4, 67.35, -162.4], [169.6, 67.35, -161]] },
  { id: 'brook.bank', wide: 5, steep: 14, paint: earth, points: [[205, 3], [216, 4.8], [226, 38.35, 3.9], [230, 38.4, 2.2]] },
  { id: 'brook.up', wide: 5, steep: 14, paint: earth, points: [[248.2, 38.4, -6.1], [251.4, 38.4, -7.8], [255, -18], [254, -40], [251, -62], [250, -84], [241, -102], [228, -118], [219, -134], [213, -149], [208, 69.4, -159], [202.5, 68, -165.5], [197, 66.95, -169.2], [195, 66.9, -169.6]] },
  { id: 'brook.last', wide: 5, steep: 14, paint: earth, points: [[234, 58], [243, 59], [250, 22.9, 57.8], [253.8, 23, 56.2]] },
  { id: 'brook.edge', wide: 5, steep: 14, paint: earth, points: [[274.2, 23, 47.7], [278, 23, 46.4], [283.5, 50], [287, 58], [287.6, 68]] },
]
