import type { Eye, State, World } from '../types'
import { machineEye } from './machine'
import { skyEye } from './sky'

/** The eye while something on the island has him in its hands; null: his own. For Game.eye. */
export const islandEye = (w: World, s: State): Eye | null => machineEye(w, s) ?? skyEye(w, s)
