// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare } from '../../types'
import { land, paint, roads } from './ground'

export const bareExit: Bare = {
  id: 'exit', file: 'last exit DO NOT DELETE', x: -196, z: -150, rx: 94, rz: 78, roads, land, paint,
  timeless: true, light: {
    top: [0.25, 0.2, 0.5], low: [1, 0.58, 0.3], glow: [1.2, 0.92, 0.66], shade: [0.68, 0.55, 0.86], haze: [90, 340], clouds: 0.75, wet: 0.7,
    // Low over the sea, a little to the right of where the road ends: it shines into the storm's face, and lies in the wet road.
    sun: [-0.447, 0.42, -0.895],
  },
}
