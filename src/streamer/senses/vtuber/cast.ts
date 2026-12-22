// The VTubers a player can be. None is a real character, mascot or brand.
import type { Character } from './parts'
import { bigTony } from './bigTony'
import { chum } from './chum'
import { gary } from './gary'
import { lagsalot } from './lagsalot'
import { miso } from './miso'
import { telly } from './telly'

export const CAST: readonly [Character, ...Character[]] = [miso, lagsalot, gary, chum, bigTony, telly]
export type VtuberId = string

/** The avatar of that name, or the first: a browser may have kept one that has since gone. */
export const character = (id: VtuberId): Character => CAST.find((c) => c.id === id) ?? CAST[0]
