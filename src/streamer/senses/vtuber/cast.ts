// The VTubers a player can be. None is a real character, mascot or brand.
import type { Character } from './parts'
import { bigTony } from './bigTony'
import { chum } from './chum'
import { gary } from './gary'
import { armchair } from './guests/armchair'
import { horse } from './guests/horse'
import { stone } from './guests/stone'
import { toolbox } from './guests/toolbox'
import { lagsalot } from './lagsalot'
import { miso } from './miso'
import { telly } from './telly'

export const CAST: readonly [Character, ...Character[]] = [miso, lagsalot, gary, chum, bigTony, telly]
export type VtuberId = string

// A call can draw a guest by their roster handle. Only CAST appears in the player's choices.
const faces = [...CAST, horse, armchair, stone, toolbox]

/** The avatar of that name, or the first: a browser may have kept one that has since gone. */
export const character = (id: VtuberId): Character => faces.find((c) => c.id === id) ?? CAST[0]
