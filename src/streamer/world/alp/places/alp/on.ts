import type { V3 } from '../../../types'
import { besides, near } from '../../path'
import { ROUND } from '../../ways'
import type { Site } from '../../../types'

// Where something is on the round: so many metres along it from the point nearest to a spot on the map, and so many to the right of its middle, as one goes with the sun (out of the yard to the garden, up beside the brook).

/** The way along the round: x of a frame turned by `yaw` looks along it, z to its right. */
export interface Here { at: V3; yaw: number; s: number }
export const mark = (x: number, z: number): number => near(ROUND, x, z)
/** `up`: so high over the land there. */
export function on(site: Site, s: number, right = 0, up = 0): Here {
  const b = besides(ROUND, s, right)
  return { at: [b.x, site.land(b.x, b.z) + up, b.z], yaw: b.yaw, s: b.s }
}
