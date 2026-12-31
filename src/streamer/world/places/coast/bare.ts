// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare } from '../../types'
import { bay } from './bay'
import { land, paint } from './ground'
import { UP } from './plan'

export const bareCoast: Bare = {
  id: 'coast', file: 'flamingos (made by ai)', x: 0, z: -262, rx: 100, rz: 84, land, paint, roads: [UP], bay,
  timeless: 'day', light: { top: [0.06, 0.66, 0.96], low: [0.8, 0.96, 1], sun: [-0.36, 0.56, -0.93], disc: [-0.36, 0.215, -0.93], glow: [1.06, 1.06, 1.04], shade: [0.62, 0.64, 0.9], haze: [120, 660], clouds: 0.45, rain: 0 },
}
