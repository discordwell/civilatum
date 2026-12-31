// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare } from '../../types'
import { ground, land } from './land'
import { ROADS } from './ways'

export const bareRunner: Bare = { id: 'runner', file: 'just the road', x: -124, z: 224, rx: 62, rz: 58, land, paint: ground, roads: ROADS }
