// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare } from '../../types'
import { land, paint, RECT, roads } from './ground'

export const bareTrail: Bare = {
  id: 'trail', file: 'trail_west_OLD', ...RECT, roads, land, paint,
  // It has been sundown here since 1985: down the street one looks beside the sun, and it is in the river. The disc stands lower than its light.
  timeless: true, light: { top: [0.2, 0.52, 0.8], low: [1, 0.85, 0.56], glow: [1.24, 0.98, 0.7], shade: [0.74, 0.62, 0.86], sun: [-0.98, 0.76, -0.17], disc: [-0.98, 0.125, -0.17],
    haze: [90, 520], clouds: 0.4 },
}
