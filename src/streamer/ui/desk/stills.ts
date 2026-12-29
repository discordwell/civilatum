// The still picture of a game that is off the stream, by its name: its tile in the work row, and a clip of it at night. A
// build's is a moment of its game without its readouts, taken by builds/shots.mjs; one with none yet is a plain tile with
// its name. stills/big has each at 1600x900, for the night's clip.
import { TIERS } from '../../builds'
import type { Tier } from '../../builds'
import { opensOn } from '../../deadwatch/days'
import { shownTier } from '../../sim/systems/build'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'

const FOUND = import.meta.glob<string>('./stills/**/*.jpg', { eager: true, query: '?url', import: 'default' })

/** 'CAR GAME (1)' is car-game-1.jpg. */
const fileOf = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** `tier`: the build it was, where that is not the one of now. */
export function stillOf(pane: PaneId, s: GameState, size?: 'big', tier: Tier = shownTier(s)): string | undefined {
  const { ground } = opensOn(s.clock.day)
  const name = pane === 'roblox' ? fileOf(TIERS[tier]!.title) : pane === 'deadwatch' && ground !== 'depot' ? `deadwatch-${ground}` : pane
  return (size && FOUND[`./stills/${size}/${name}.jpg`]) ?? FOUND[`./stills/${name}.jpg`]
}
