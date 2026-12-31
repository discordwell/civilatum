import { turned, type Frame } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../land/noise'
import type { Road, Site, State, V3, World } from '../../types'
import { trackAt, trackNear } from './line'

// The pit lane: over the zebra, round behind the crowd, past the box before the giant cone, and back on to the straight where the first bend begins.
// It is for whoever steers into it: with W alone one is led on to the track, and into the race (a stranger, 2026-12-31: "rode into the pit without wanting to").

/** Its line, as [metres along the track, metres to the right of its middle]. */
const LINE: readonly (readonly [s: number, side: number])[] = [[10, 0], [10, 9], [12, 17], [18, 23], [26, 25.5], [34, 25.5], [46, 25.5], [55, 21], [63, 13.5], [72, 5.5], [84, 1]]
/** So far beside the middle of the track one is in the lane, and no longer on the zebra. */
const IN = 12
const flat = ([s, side]: readonly [number, number]): readonly [number, number] => { const { at } = trackAt(s, side); return [at[0], at[2]] }
/** Newer than the track, and darker. */
export const lane: Road = { id: 'rally.pit', wide: 7, pull: (x, z) => (trackNear(x, z).side > IN ? 1 : 0), steep: 12, points: LINE.map(flat), paint: { floor: 'road', tint: [0.27, 0.27, 0.36] } }

const [BX, BZ] = flat([34, 25.5])
/** The box: x the way one drives, z towards the giant cone. */
export const boxAt = (site: Site): Frame => turned([BX, site.land(BX, BZ), BZ], trackAt(34).yaw)
/** A point in its measure: metres ahead of it, and to its right. */
export const inBox = (f: Frame, [x, , z]: V3): { ahead: number; right: number } => {
  const [dx, dz] = [x - f.o[0], z - f.o[2]]
  return { ahead: dx * f.x[0] + dz * f.x[2], right: dx * f.z[0] + dz * f.z[2] }
}

/** So far beside its middle one is on it; the speed limit up to the box; and how fast it turns whoever does not steer. */
const REACH = 3.8, LIMIT = 7.2, TURNS = 0.032
/** Waves him along it, for one tick. Whoever steers is left alone, and whoever comes the wrong way. Returns metres to the box along the lane, null when he is not on it. */
export function waves(w: World, s: State, box: Frame): number | null {
  const r = s.ride, line = w.ways[lane.id]?.points
  if (!line || r.kind !== 'wheel' || r.air || s.fall || s.held || s.rail) return null
  let [best, off, to, before] = [REACH, 0, 0, 0]
  for (let i = 1, gone = 0; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!], [dx, dz] = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(dx, dz) || 1
    const u = clamp(((r.at[0] - a[0]) * dx + (r.at[2] - a[2]) * dz) / (l * l))
    const [ox, oz] = [r.at[0] - a[0] - dx * u, r.at[2] - a[2] - dz * u], far = Math.hypot(ox, oz)
    if (far < best && Math.abs(r.at[1] - a[1] - (b[1] - a[1]) * u) < 1.5) [best, off, to, before] = [far, (oz * dx - ox * dz) / l, Math.atan2(-dz, dx), gone + l * u]
    gone += l
  }
  if (best === REACH || trackNear(r.at[0], r.at[2]).side < (before < 40 ? IN : 0)) return null
  const turn = to + Math.atan(off / 5) - r.yaw, by = Math.atan2(Math.sin(turn), Math.cos(turn))
  if (Math.abs(by) > 1.35) return null
  const { ahead } = inBox(box, r.at), left = before > 60 ? -ahead : Math.max(-ahead, 0.01)
  if (Math.abs(s.input.lean ?? 0) < 0.1 && r.v > 1 && before > 3) {
    r.yaw += clamp(by * 0.14, -TURNS, TURNS)
    if (left > 0 && r.v > LIMIT) r.v -= 0.09
  }
  return left
}
