// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare } from '../../types'
import { land, paint, RECT, roads } from './ground'

export const bareTrail: Bare = {
  id: 'trail', file: 'trail_west_OLD', ...RECT, roads, land, paint,
  light: { top: [0.16, 0.62, 0.86], low: [1, 0.93, 0.74], sun: [-0.62, 0.55, 0.35], shade: [0.62, 0.55, 0.78], haze: [80, 420] },
}
