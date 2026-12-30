import type { Place } from '../types'
import { coast } from './coast'
import { exit } from './exit'
import { flips } from './flips'
import { heap } from './heap'
import { plate } from './plate'
import { rally } from './rally'
import { ring } from './ring'
import { runner } from './runner'
import { trail } from './trail'
import { under } from './under'

/** Of two that overlap the first one has the ground. `ring` is all that lies between the others, so it is the last. */
export const PLACES: readonly Place[] = [heap, plate, trail, exit, coast, flips, rally, runner, under, ring]
