// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare } from '../../types'
import { land, paint } from './ground'
import { UP } from './plan'

export const bareCoast: Bare = {
  id: 'coast', file: 'flamingos (made by ai)', x: 0, z: -262, rx: 100, rz: 84, land, paint, roads: [UP],
  light: { top: [0.26, 0.74, 0.96], low: [0.93, 0.95, 0.95], glow: [1.1, 1.04, 0.95], shade: [0.76, 0.64, 0.86], haze: [120, 620], clouds: 0.5, rain: 0 },
}
