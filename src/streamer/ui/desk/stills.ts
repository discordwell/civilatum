// The still picture of a game that is off the stream, by its name: its tile in the work row, and a clip of it at night. A
// build's is a moment of its game without its readouts, taken by builds/shots.mjs; one with none yet is a plain tile with
// its name. stills/big has each at 1600x900, for the night's clip.
import { tierDef } from '../../builds'
import type { Tier } from '../../builds'
import { alpPicture } from '../../builds/titles'
import { opensOn } from '../../deadwatch/days'
import { guiseNow } from '../../gacha/duel/scene'
import { shownTier } from '../../sim/systems/build'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'

const FOUND = import.meta.glob<string>('./stills/**/*.jpg', { eager: true, query: '?url', import: 'default' })

/** 'CAR GAME (1)' is car-game-1.jpg. */
const fileOf = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/**
 * Gamblor's is who stands there now. The four were taken by hand, of ?game=streamer&only=gacha&still=1&auto=none&closed=<n>&size=1000x1340 without its
 * name: 900 by 580 from its top, round his middle.
 */
function machine(s: GameState): string {
  const guise = guiseNow(s.gacha.duel, s.clock.sec)
  return guise === 'himself' ? 'gacha' : `gacha-${guise}`
}

/** `tier`: the build it was, where that is not the one of now. */
export function stillOf(pane: PaneId, s: GameState, size?: 'big', tier: Tier = shownTier(s)): string | undefined {
  // The finished game has one picture of itself, wherever it stands still.
  if (pane === 'roblox' && tierDef(tier).build === 'alp') return alpPicture
  const { ground } = opensOn(s.clock.day)
  const name =
    pane === 'roblox' ? fileOf(tierDef(tier).title) : pane === 'deadwatch' && ground !== 'depot' ? `deadwatch-${ground}` : pane === 'gacha' && !size ? machine(s) : pane
  return (size && FOUND[`./stills/${size}/${name}.jpg`]) ?? FOUND[`./stills/${name}.jpg`]
}
