// Everything he can wear, by its name.
import { fish } from './fish'
import { fog } from './fog'
import { gong } from './gong'
import { hat } from './hat'
import { horse } from './horse'
import { lamp } from './lamp'
import { parrot } from './parrot'
import { sign } from './sign'
import type { StuffId, Thing } from './types'
import { violin } from './violin'

/** His double of cardboard is his own face again, printed (ui/stuff/OnFace.tsx). */
const cardboard: Thing = { id: 'cardboard', paint: () => ({}), Drawing: () => null }

export const THINGS: Record<StuffId, Thing> = { parrot, hat, violin, fish, gong, sign, fog, cardboard, lamp, horse }
