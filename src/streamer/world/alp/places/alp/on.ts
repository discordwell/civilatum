import type { Site, V3 } from '../../../types'
import { besides, near, type Track } from '../../path'
import { ROUND } from '../../ways'

// Where something is on the round: so many metres along it from the point nearest to a spot on the map, and so many to the right of its middle, as one goes with the sun (out of the yard to the garden, up beside the brook).

/** The way along the round: x of a frame turned by `yaw` looks along it, z to its right. */
export interface Here { at: V3; yaw: number; s: number }
export const mark = (x: number, z: number): number => near(ROUND, x, z)
/** `up`: so high over the land there; `of`: on another path than the round. */
export function on(site: Site, s: number, right = 0, up = 0, of: Track = ROUND): Here {
  const b = besides(of, s, right)
  return { at: [b.x, site.land(b.x, b.z) + up, b.z], yaw: b.yaw, s: b.s }
}
