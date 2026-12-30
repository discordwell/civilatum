// What there is under the map before anything has been set down in it: places/first.ts.
import type { Bare } from '../../types'
import { TOP } from '../plate/ground'
import { DEEP, HOLE } from './plan'

export const bareUnder: Bare = { id: 'under', file: 'New Folder', x: 0, z: 235, rx: 74, rz: 64, y: [DEEP - 100, DEEP + 100], holes: [[HOLE.x, HOLE.z, TOP - 0.18]] }
