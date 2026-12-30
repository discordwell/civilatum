// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare } from '../../types'
import { land, paint, roads } from './ground'

export const bareExit: Bare = {
  id: 'exit', file: 'last exit DO NOT DELETE', x: -196, z: -150, rx: 94, rz: 78, roads, land, paint,
  timeless: true, light: {
    top: [0.34, 0.24, 0.54], low: [1, 0.54, 0.29], glow: [1.12, 0.94, 0.78], shade: [0.6, 0.44, 0.76], haze: [90, 300], clouds: 0.5,
  },
}
